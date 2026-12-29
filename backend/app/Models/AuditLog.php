<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'actor_id',
    'actor_name',
    'actor_role',
    'action',
    'target_type',
    'target_id',
    'details',
])]
class AuditLog extends Model
{
    protected function casts(): array
    {
        return [
            'details' => 'array',
        ];
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    public static function record(?User $actor, string $action, string $targetType, string|int|null $targetId = null, array $details = []): self
    {
        return self::create([
            'actor_id' => $actor?->id,
            'actor_name' => $actor?->name ?? 'System',
            'actor_role' => $actor?->role ?? 'system',
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId !== null ? (string) $targetId : null,
            'details' => $details,
        ]);
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'actorId' => $this->actor_id,
            'actorName' => $this->actor_name,
            'actorRole' => $this->actor_role,
            'action' => $this->action,
            'targetType' => $this->target_type,
            'targetId' => $this->target_id,
            'details' => $this->details ?? [],
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
