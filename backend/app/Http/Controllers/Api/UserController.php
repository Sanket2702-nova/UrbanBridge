<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $actor = $request->user();
        $query = User::query();

        if ($actor->role === 'admin') {
            $query->where('role', 'officer');
            if ($actor->area) {
                $query->where(function ($q) use ($actor) {
                    $q->where('area', $actor->area)
                        ->orWhereNull('area')
                        ->orWhere('area', '');
                });
            }
        } else {
            $query->where('role', '!=', 'citizen');
        }

        $users = $query
            ->orderByRaw("CASE role WHEN 'superadmin' THEN 1 WHEN 'admin' THEN 2 WHEN 'officer' THEN 3 ELSE 4 END")
            ->orderBy('name')
            ->get()
            ->map(fn (User $u) => $this->formatUser($u));

        return response()->json([
            'success' => true,
            'users' => $users,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $actor = $request->user();
        $allowedRoles = $actor->role === 'superadmin' ? 'in:admin,officer' : 'in:officer';

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', 'string', $allowedRoles],
            'phone' => ['nullable', 'string', 'max:30'],
            'area' => ['nullable', 'string', 'max:120'],
        ]);

        $area = trim((string) ($validated['area'] ?? ''));
        if ($area === '' && $actor->role === 'admin' && $actor->area) {
            $area = $actor->area;
        }

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => $validated['password'],
            'role' => $validated['role'],
            'phone' => trim($validated['phone'] ?? ''),
            'area' => $area !== '' ? $area : null,
        ]);

        AuditLog::record($actor, 'user.created', 'user', $user->id, [
            'name' => $user->name,
            'role' => $user->role,
            'area' => $user->area,
        ]);

        return response()->json([
            'success' => true,
            'user' => $this->formatUser($user),
        ], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $actor = $request->user();

        if ($actor->role === 'admin' && $user->role !== 'officer') {
            return response()->json([
                'success' => false,
                'message' => 'Admins can only update officer accounts.',
            ], 403);
        }

        if ($user->role === 'superadmin' && $actor->id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Super admin accounts cannot be modified here.',
            ], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'area' => ['nullable', 'string', 'max:120'],
        ]);

        if (array_key_exists('name', $validated)) {
            $user->name = trim($validated['name']);
        }
        if (array_key_exists('phone', $validated)) {
            $user->phone = trim((string) ($validated['phone'] ?? ''));
        }
        if (array_key_exists('area', $validated)) {
            $area = trim((string) ($validated['area'] ?? ''));
            $user->area = $area !== '' ? $area : null;
        }
        $user->save();

        AuditLog::record($actor, 'user.updated', 'user', $user->id, [
            'name' => $user->name,
            'role' => $user->role,
            'area' => $user->area,
        ]);

        return response()->json([
            'success' => true,
            'user' => $this->formatUser($user),
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $actor = $request->user();

        if ($user->id === $actor->id) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot delete your own account.',
            ], 422);
        }

        if ($user->role === 'superadmin') {
            return response()->json([
                'success' => false,
                'message' => 'Super admin accounts cannot be deleted here.',
            ], 422);
        }

        if ($actor->role === 'admin' && $user->role !== 'officer') {
            return response()->json([
                'success' => false,
                'message' => 'Admins can only delete officer accounts.',
            ], 403);
        }

        AuditLog::record($actor, 'user.deleted', 'user', $user->id, [
            'name' => $user->name,
            'role' => $user->role,
            'area' => $user->area,
        ]);

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'User deleted successfully',
        ]);
    }

    private function formatUser(User $u): array
    {
        return [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'role' => $u->role,
            'phone' => $u->phone ?? '',
            'area' => $u->area ?? '',
            'createdAt' => $u->created_at?->toIso8601String(),
        ];
    }
}
