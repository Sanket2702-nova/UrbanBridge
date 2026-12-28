<?php

namespace App\Services;

use App\Models\Complaint;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ComplaintNotificationService
{
    public function notifyFiled(Complaint $complaint): void
    {
        $this->dispatch(
            $complaint->citizen?->email,
            "UrbanBridge: Complaint #{$complaint->id} Registered",
            "Your complaint \"{$complaint->title}\" ({$complaint->category}, priority: {$complaint->priority}) has been registered at {$complaint->location_address}."
        );

        $this->dispatch(
            $complaint->department?->head_email,
            "UrbanBridge: New {$complaint->priority} Ticket #{$complaint->id}",
            "A new {$complaint->category} complaint \"{$complaint->title}\" was filed at {$complaint->location_address}."
        );
    }

    public function notifyAssigned(Complaint $complaint): void
    {
        $deptName = $complaint->department?->name ?? $complaint->category;

        $this->dispatch(
            $complaint->citizen?->email,
            "UrbanBridge: Complaint #{$complaint->id} Assigned",
            "Your complaint \"{$complaint->title}\" has been assigned to the {$deptName} department (priority: {$complaint->priority})."
        );

        $this->dispatch(
            $complaint->officer?->email ?? $complaint->department?->head_email,
            "UrbanBridge: Ticket #{$complaint->id} Dispatched",
            "Complaint \"{$complaint->title}\" at {$complaint->location_address} has been dispatched to {$deptName} (priority: {$complaint->priority})."
        );
    }

    public function notifyResolved(Complaint $complaint): void
    {
        $notes = $complaint->completion_notes ?: 'Issue has been resolved.';

        $this->dispatch(
            $complaint->citizen?->email,
            "UrbanBridge: Complaint #{$complaint->id} Resolved",
            "Your complaint \"{$complaint->title}\" has been marked resolved.\n\nNotes: {$notes}"
        );
    }

    private function dispatch(?string $recipient, string $subject, string $body): void
    {
        if (! $recipient) {
            return;
        }

        try {
            Log::info('Complaint notification', [
                'to' => $recipient,
                'subject' => $subject,
                'body' => $body,
            ]);

            if (config('mail.default') && config('mail.default') !== 'log') {
                Mail::raw($body, function ($message) use ($recipient, $subject) {
                    $message->to($recipient)->subject($subject);
                });
            }
        } catch (\Throwable $e) {
            Log::warning('Complaint notification failed', [
                'to' => $recipient,
                'subject' => $subject,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
