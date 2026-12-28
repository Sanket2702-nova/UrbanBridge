<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DepartmentController extends Controller
{
    public function index(): JsonResponse
    {
        $departments = Department::orderBy('name')->get()->map(fn (Department $d) => $this->formatDepartment($d));

        return response()->json([
            'success' => true,
            'departments' => $departments,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:64', 'regex:/^[a-z0-9_-]+$/i', 'unique:departments,name'],
            'headEmail' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
        ]);

        $department = Department::create([
            'name' => strtolower(trim($validated['name'])),
            'head_email' => trim($validated['headEmail']),
            'phone' => trim($validated['phone']),
        ]);

        return response()->json([
            'success' => true,
            'department' => $this->formatDepartment($department),
        ], 201);
    }

    public function update(Request $request, Department $department): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:64', 'regex:/^[a-z0-9_-]+$/i', Rule::unique('departments', 'name')->ignore($department->id)],
            'headEmail' => ['sometimes', 'email', 'max:255'],
            'phone' => ['sometimes', 'string', 'max:30'],
        ]);

        if (array_key_exists('name', $validated)) {
            $department->name = strtolower(trim($validated['name']));
        }
        if (array_key_exists('headEmail', $validated)) {
            $department->head_email = trim($validated['headEmail']);
        }
        if (array_key_exists('phone', $validated)) {
            $department->phone = trim($validated['phone']);
        }
        $department->save();

        return response()->json([
            'success' => true,
            'department' => $this->formatDepartment($department),
        ]);
    }

    public function destroy(Department $department): JsonResponse
    {
        $department->delete();

        return response()->json([
            'success' => true,
            'message' => 'Department deleted successfully',
        ]);
    }

    private function formatDepartment(Department $d): array
    {
        return [
            'id' => $d->id,
            '_id' => (string) $d->id,
            'name' => $d->name,
            'headEmail' => $d->head_email,
            'phone' => $d->phone,
        ];
    }
}
