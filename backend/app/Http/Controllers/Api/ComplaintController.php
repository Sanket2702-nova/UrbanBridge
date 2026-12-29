<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Complaint;
use App\Models\Department;
use App\Models\User;
use App\Services\ComplaintNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ComplaintController extends Controller
{
    public function __construct(private readonly ComplaintNotificationService $notifications)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Complaint::with(['citizen', 'officer', 'department', 'upvoters'])->latest();

        if ($user->role === 'citizen') {
            $query->where('citizen_id', $user->id);
        } elseif ($user->role === 'admin' && ! empty($user->area)) {
            $areaPattern = '%' . strtolower(trim($user->area)) . '%';
            $query->whereRaw('LOWER(location_address) LIKE ?', [$areaPattern]);
        } elseif ($user->role === 'officer') {
            $query->where(function ($q) use ($user) {
                $q->where('officer_id', $user->id)
                    ->orWhere(function ($unassigned) use ($user) {
                        $unassigned->whereNull('officer_id')
                            ->whereIn('status', ['assigned', 'in-progress']);
                        if (! empty($user->area)) {
                            $areaPattern = '%' . strtolower(trim($user->area)) . '%';
                            $unassigned->whereRaw('LOWER(location_address) LIKE ?', [$areaPattern]);
                        }
                    });
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('category')) {
            $query->where('category', $request->string('category'));
        }

        $complaints = $query->get()->map(fn (Complaint $c) => $c->toApiArray($user->id));

        return response()->json([
            'success' => true,
            'complaints' => $complaints,
        ]);
    }

    public function nearby(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lat' => ['required', 'numeric'],
            'lng' => ['required', 'numeric'],
            'radiusKm' => ['nullable', 'numeric', 'min:0.1', 'max:25'],
            'category' => ['nullable', 'string'],
        ]);

        $lat = (float) $validated['lat'];
        $lng = (float) $validated['lng'];
        $radiusKm = (float) ($validated['radiusKm'] ?? 1.0);
        $userId = $request->user()->id;

        $query = Complaint::with(['citizen', 'officer', 'department', 'upvoters'])
            ->where('status', '!=', 'resolved');

        if (! empty($validated['category'])) {
            $query->where('category', $validated['category']);
        }

        $nearby = $query->get()
            ->map(function (Complaint $c) use ($lat, $lng, $userId) {
                $distance = $this->haversineKm($lat, $lng, (float) $c->location_latitude, (float) $c->location_longitude);
                $payload = $c->toApiArray($userId);
                $payload['distanceKm'] = round($distance, 2);
                return $payload;
            })
            ->filter(fn (array $item) => $item['distanceKm'] <= $radiusKm)
            ->sortBy('distanceKm')
            ->take(5)
            ->values();

        return response()->json([
            'success' => true,
            'complaints' => $nearby,
        ]);
    }

    public function upvote(Request $request, Complaint $complaint): JsonResponse
    {
        $userId = $request->user()->id;

        DB::transaction(function () use ($complaint, $userId) {
            $exists = $complaint->upvoters()->where('users.id', $userId)->exists();
            if ($exists) {
                $complaint->upvoters()->detach($userId);
                $complaint->upvotes = max(0, ((int) $complaint->upvotes) - 1);
            } else {
                $complaint->upvoters()->attach($userId);
                $complaint->upvotes = ((int) $complaint->upvotes) + 1;

                if ($complaint->upvotes >= 10 && $complaint->priority !== 'critical') {
                    $complaint->priority = 'critical';
                } elseif ($complaint->upvotes >= 5 && in_array($complaint->priority, ['low', 'medium'], true)) {
                    $complaint->priority = 'high';
                } elseif ($complaint->upvotes >= 3 && $complaint->priority === 'low') {
                    $complaint->priority = 'medium';
                }
            }
            $complaint->save();
        });

        $complaint->load(['citizen', 'officer', 'department', 'upvoters']);

        return response()->json([
            'success' => true,
            'complaint' => $complaint->toApiArray($userId),
        ]);
    }

    private function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadius = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return 2 * $earthRadius * asin(min(1.0, sqrt($a)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category' => ['required', 'string', 'in:garbage,water,road,light,traffic,parking,toilet,sewage,pollution,parks,electricity,emergency,animal,others'],
            'priority' => ['sometimes', 'string', 'in:critical,high,medium,low'],
            'location' => ['required', 'array'],
            'location.address' => ['required', 'string'],
            'location.latitude' => ['required', 'numeric'],
            'location.longitude' => ['required', 'numeric'],
            'imageUrl' => ['nullable', 'string'],
        ]);

        $dept = Department::where('name', $validated['category'])->first();

        $complaint = Complaint::create([
            'title' => $validated['title'],
            'description' => $validated['description'],
            'category' => $validated['category'],
            'priority' => $validated['priority'] ?? 'medium',
            'status' => 'pending',
            'location_address' => $validated['location']['address'],
            'location_latitude' => $validated['location']['latitude'],
            'location_longitude' => $validated['location']['longitude'],
            'image_url' => $validated['imageUrl'] ?? '',
            'citizen_id' => $request->user()->id,
            'department_id' => $dept?->id,
        ]);

        $complaint->load(['citizen', 'officer', 'department', 'upvoters']);
        $this->notifications->notifyFiled($complaint);

        return response()->json([
            'success' => true,
            'complaint' => $complaint->toApiArray($request->user()->id),
        ], 201);
    }

    public function show(Request $request, Complaint $complaint): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'citizen' && $complaint->citizen_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Not authorized to view this complaint',
            ], 403);
        }

        $complaint->load(['citizen', 'officer', 'department']);

        return response()->json([
            'success' => true,
            'complaint' => $complaint->toApiArray(),
        ]);
    }

    public function updateStatus(Request $request, Complaint $complaint): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'officer' && $complaint->officer_id && $complaint->officer_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Not authorized to resolve this complaint',
            ], 403);
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:pending,assigned,in-progress,resolved'],
            'completionNotes' => ['nullable', 'string'],
            'completionImageUrl' => ['nullable', 'string'],
        ]);

        if (isset($validated['status'])) {
            $complaint->status = $validated['status'];
        }

        if ($complaint->status === 'resolved') {
            $complaint->completion_notes = $validated['completionNotes'] ?? $complaint->completion_notes;
            $complaint->completion_image_url = $validated['completionImageUrl'] ?? $complaint->completion_image_url;
            $complaint->resolved_at = now();
        }

        $complaint->save();
        $complaint->load(['citizen', 'officer', 'department', 'upvoters']);

        if ($complaint->status === 'resolved') {
            $this->notifications->notifyResolved($complaint);
        }

        AuditLog::record($user, 'complaint.status_updated', 'complaint', $complaint->id, [
            'title' => $complaint->title,
            'status' => $complaint->status,
            'notes' => $complaint->completion_notes,
        ]);

        return response()->json([
            'success' => true,
            'complaint' => $complaint->toApiArray($user->id),
        ]);
    }

    public function feedback(Request $request, Complaint $complaint): JsonResponse
    {
        $user = $request->user();
        if ($complaint->citizen_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Only the citizen who filed this complaint can rate it.',
            ], 403);
        }
        if ($complaint->status !== 'resolved') {
            return response()->json([
                'success' => false,
                'message' => 'Only resolved complaints can be rated.',
            ], 422);
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $complaint->rating = $validated['rating'];
        $complaint->feedback_notes = trim((string) ($validated['notes'] ?? ''));
        $complaint->save();
        $complaint->load(['citizen', 'officer', 'department', 'upvoters']);

        $this->notifications->notifyFeedback($complaint, $complaint->rating);
        AuditLog::record($user, 'complaint.rated', 'complaint', $complaint->id, [
            'title' => $complaint->title,
            'rating' => $complaint->rating,
        ]);

        return response()->json([
            'success' => true,
            'complaint' => $complaint->toApiArray($user->id),
        ]);
    }

    public function reopen(Request $request, Complaint $complaint): JsonResponse
    {
        $user = $request->user();
        if ($complaint->citizen_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Only the citizen who filed this complaint can reopen it.',
            ], 403);
        }
        if ($complaint->status !== 'resolved') {
            return response()->json([
                'success' => false,
                'message' => 'Only resolved complaints can be reopened.',
            ], 422);
        }

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:1000'],
        ]);

        $reason = trim($validated['reason']);
        $complaint->status = $complaint->officer_id ? 'assigned' : 'pending';
        $complaint->reopen_count = ((int) ($complaint->reopen_count ?? 0)) + 1;
        $complaint->reopened_reason = $reason;
        $complaint->resolved_at = null;
        $complaint->rating = null;
        $complaint->save();
        $complaint->load(['citizen', 'officer', 'department', 'upvoters']);

        $this->notifications->notifyReopened($complaint, $reason);
        AuditLog::record($user, 'complaint.reopened', 'complaint', $complaint->id, [
            'title' => $complaint->title,
            'reason' => $reason,
            'reopenCount' => $complaint->reopen_count,
        ]);

        return response()->json([
            'success' => true,
            'complaint' => $complaint->toApiArray($user->id),
        ]);
    }

    public function assign(Request $request, Complaint $complaint): JsonResponse
    {
        $validated = $request->validate([
            'departmentId' => ['nullable', 'integer', 'exists:departments,id'],
            'officerId' => ['nullable', 'integer', 'exists:users,id'],
            'officerName' => ['nullable', 'string', 'max:255'],
            'priority' => ['nullable', 'string', 'in:critical,high,medium,low'],
        ]);

        if (array_key_exists('departmentId', $validated) && $validated['departmentId'] !== null) {
            $complaint->department_id = $validated['departmentId'];
        }
        if (array_key_exists('officerId', $validated) && $validated['officerId'] !== null) {
            $complaint->officer_id = $validated['officerId'];
        } elseif (! empty($validated['officerName'])) {
            $matchedOfficer = User::where('role', 'officer')
                ->whereRaw('LOWER(name) = ?', [strtolower(trim($validated['officerName']))])
                ->first();
            if ($matchedOfficer) {
                $complaint->officer_id = $matchedOfficer->id;
            }
        }
        if (! $complaint->officer_id) {
            $defaultOfficer = User::where('role', 'officer')->orderBy('id')->first();
            if ($defaultOfficer) {
                $complaint->officer_id = $defaultOfficer->id;
            }
        }
        if (! empty($validated['priority'])) {
            $complaint->priority = $validated['priority'];
        }

        $complaint->status = 'assigned';
        $complaint->save();
        $complaint->load(['citizen', 'officer', 'department', 'upvoters']);
        $this->notifications->notifyAssigned($complaint);

        AuditLog::record($request->user(), 'complaint.assigned', 'complaint', $complaint->id, [
            'title' => $complaint->title,
            'department' => $complaint->department?->name ?? $complaint->category,
            'officer' => $complaint->officer?->name,
            'priority' => $complaint->priority,
        ]);

        return response()->json([
            'success' => true,
            'complaint' => $complaint->toApiArray($request->user()->id),
        ]);
    }

    public function destroy(Request $request, Complaint $complaint): JsonResponse
    {
        AuditLog::record($request->user(), 'complaint.deleted', 'complaint', $complaint->id, [
            'title' => $complaint->title,
            'category' => $complaint->category,
        ]);

        $complaint->delete();

        return response()->json([
            'success' => true,
            'message' => 'Complaint deleted successfully',
        ]);
    }

    public function kpis(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'stats' => [
                'total' => Complaint::count(),
                'pending' => Complaint::where('status', 'pending')->count(),
                'assigned' => Complaint::where('status', 'assigned')->count(),
                'inProgress' => Complaint::where('status', 'in-progress')->count(),
                'resolved' => Complaint::where('status', 'resolved')->count(),
                'activeUsers' => User::count(),
            ],
        ]);
    }
}
