<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable([
    'title',
    'description',
    'category',
    'priority',
    'status',
    'upvotes',
    'location_address',
    'location_latitude',
    'location_longitude',
    'image_url',
    'citizen_id',
    'officer_id',
    'department_id',
    'completion_notes',
    'completion_image_url',
    'resolved_at',
    'rating',
    'feedback_notes',
    'reopen_count',
    'reopened_reason',
])]
class Complaint extends Model
{
    protected function casts(): array
    {
        return [
            'location_latitude' => 'float',
            'location_longitude' => 'float',
            'resolved_at' => 'datetime',
            'rating' => 'integer',
            'reopen_count' => 'integer',
        ];
    }

    public function citizen(): BelongsTo
    {
        return $this->belongsTo(User::class, 'citizen_id');
    }

    public function officer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'officer_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function upvoters(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'complaint_upvotes')->withTimestamps();
    }

    /**
     * Format complaint payload to match the existing frontend/Node API shape.
     */
    public function toApiArray(?int $viewerId = null): array
    {
        $hasUpvoted = false;
        if ($viewerId !== null) {
            $hasUpvoted = $this->relationLoaded('upvoters')
                ? $this->upvoters->contains('id', $viewerId)
                : $this->upvoters()->where('users.id', $viewerId)->exists();
        }

        return [
            'id' => $this->id,
            '_id' => (string) $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'priority' => $this->priority,
            'status' => $this->status,
            'upvotes' => (int) ($this->upvotes ?? 0),
            'hasUpvoted' => $hasUpvoted,
            'location' => [
                'address' => $this->location_address,
                'latitude' => (float) $this->location_latitude,
                'longitude' => (float) $this->location_longitude,
            ],
            'imageUrl' => $this->image_url ?? '',
            'citizenId' => $this->relationLoaded('citizen') && $this->citizen ? [
                'id' => $this->citizen->id,
                '_id' => (string) $this->citizen->id,
                'name' => $this->citizen->name,
                'email' => $this->citizen->email,
                'phone' => $this->citizen->phone,
            ] : $this->citizen_id,
            'officerId' => $this->relationLoaded('officer') && $this->officer ? [
                'id' => $this->officer->id,
                '_id' => (string) $this->officer->id,
                'name' => $this->officer->name,
                'email' => $this->officer->email,
                'phone' => $this->officer->phone,
            ] : $this->officer_id,
            'departmentId' => $this->relationLoaded('department') && $this->department ? [
                'id' => $this->department->id,
                '_id' => (string) $this->department->id,
                'name' => $this->department->name,
                'headEmail' => $this->department->head_email,
                'phone' => $this->department->phone,
            ] : $this->department_id,
            'resolutionDetails' => [
                'completionNotes' => $this->completion_notes ?? '',
                'completionImageUrl' => $this->completion_image_url ?? '',
                'resolvedAt' => $this->resolved_at?->toIso8601String(),
            ],
            'rating' => $this->rating !== null ? (int) $this->rating : null,
            'feedbackNotes' => $this->feedback_notes ?? '',
            'reopenCount' => (int) ($this->reopen_count ?? 0),
            'reopenedReason' => $this->reopened_reason ?? '',
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
