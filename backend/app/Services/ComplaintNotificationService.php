<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\Complaint;
use App\Models\Emergency;
use App\Models\User;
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

        $this->createInApp(
            $complaint->citizen_id,
            'complaint_filed',
            "Complaint #{$complaint->id} Registered",
            "\"{$complaint->title}\" has been logged for {$complaint->category}.",
            $complaint->id
        );

        $this->notifyAdminsForArea(
            $complaint->location_address,
            'complaint_new',
            "New {$complaint->priority} Complaint",
            "\"{$complaint->title}\" filed at {$complaint->location_address}.",
            $complaint->id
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

        $this->createInApp(
            $complaint->citizen_id,
            'complaint_assigned',
            "Complaint #{$complaint->id} Assigned",
            "Assigned to {$deptName} department (priority: {$complaint->priority}).",
            $complaint->id
        );

        $this->createInApp(
            $complaint->officer_id,
            'complaint_dispatched',
            "New Ticket Assigned #{$complaint->id}",
            "\"{$complaint->title}\" at {$complaint->location_address} needs attention.",
            $complaint->id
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

        $this->createInApp(
            $complaint->citizen_id,
            'complaint_resolved',
            "Complaint #{$complaint->id} Resolved",
            "\"{$complaint->title}\" was marked resolved. Please verify and rate the fix!",
            $complaint->id
        );
    }

    public function notifyReopened(Complaint $complaint, string $reason): void
    {
        $this->createInApp(
            $complaint->officer_id,
            'complaint_reopened',
            "Complaint #{$complaint->id} Reopened",
            "Citizen reopened \"{$complaint->title}\": {$reason}",
            $complaint->id
        );

        $this->notifyAdminsForArea(
            $complaint->location_address,
            'complaint_reopened',
            "Complaint #{$complaint->id} Reopened",
            "Citizen reopened \"{$complaint->title}\": {$reason}",
            $complaint->id
        );
    }

    public function notifyFeedback(Complaint $complaint, int $rating): void
    {
        $this->createInApp(
            $complaint->officer_id,
            'complaint_rated',
            "Citizen Rated #{$complaint->id}: {$rating}/5 ★",
            "\"{$complaint->title}\" received a {$rating}-star rating from the citizen.",
            $complaint->id
        );
    }

    public function notifyEmergency(Emergency $emergency): void
    {
        $type = strtoupper($emergency->emergency_type);
        $this->notifyAdminsForArea(
            '',
            'sos_alert',
            "SOS Alert: {$type}",
            "Emergency triggered at ({$emergency->latitude}, {$emergency->longitude}).",
            null
        );

        $officers = User::where('role', 'officer')->pluck('id');
        foreach ($officers as $officerId) {
            $this->createInApp(
                $officerId,
                'sos_alert',
                "SOS Alert: {$type}",
                "Emergency triggered at ({$emergency->latitude}, {$emergency->longitude}).",
                null
            );
        }
    }

    private function notifyAdminsForArea(string $address, string $type, string $title, string $message, ?int $complaintId): void
    {
        $lowerAddress = strtolower(trim($address));
        $admins = User::whereIn('role', ['admin', 'superadmin'])->get();

        foreach ($admins as $admin) {
            if ($admin->role === 'superadmin' || empty($admin->area) || $lowerAddress === '' || str_contains($lowerAddress, strtolower(trim($admin->area)))) {
                $this->createInApp($admin->id, $type, $title, $message, $complaintId);
            }
        }
    }

    private function createInApp(?int $userId, string $type, string $title, string $message, ?int $complaintId): void
    {
        if (! $userId) {
            return;
        }

        try {
            AppNotification::create([
                'user_id' => $userId,
                'type' => $type,
                'title' => $title,
                'message' => $message,
                'complaint_id' => $complaintId,
                'is_read' => false,
            ]);
        } catch (\Throwable $e) {
            Log::warning('In-app notification failed', [
                'user_id' => $userId,
                'type' => $type,
                'error' => $e->getMessage(),
            ]);
        }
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
