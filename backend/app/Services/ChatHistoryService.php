<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class ChatHistoryService
{
    public function getSession(int $userId): array
    {
        $row = DB::table('chat_sessions')->where('user_id', $userId)->first();

        return [
            'messages' => $row ? (json_decode((string) $row->messages, true) ?: []) : [],
            'draft' => $row ? (json_decode((string) $row->draft, true) ?: []) : [],
        ];
    }

    public function appendTurn(int $userId, string $userMessage, string $aiReply, array $draft): void
    {
        $current = $this->getSession($userId);
        $messages = $current['messages'];
        $messages[] = [
            'sender' => 'user',
            'text' => $userMessage,
            'timestamp' => now()->toIso8601String(),
        ];
        $messages[] = [
            'sender' => 'ai',
            'text' => $aiReply,
            'timestamp' => now()->toIso8601String(),
        ];
        $messages = array_slice($messages, -50);

        DB::table('chat_sessions')->updateOrInsert(
            ['user_id' => $userId],
            [
                'messages' => json_encode($messages),
                'draft' => json_encode($draft),
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );
    }

    public function clearSession(int $userId): void
    {
        DB::table('chat_sessions')->where('user_id', $userId)->delete();
    }
}
