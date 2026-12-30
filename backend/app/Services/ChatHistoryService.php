<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ChatHistoryService
{
    public function driver(): string
    {
        return $this->useMongo() ? 'mongodb' : 'sql';
    }

    private function useMongo(): bool
    {
        $dsn = (string) config('database.connections.mongodb.dsn', '');

        return $dsn !== '' && extension_loaded('mongodb') && class_exists(\MongoDB\Driver\Manager::class);
    }

    private function mongoNamespace(): string
    {
        $db = (string) config('database.connections.mongodb.database', 'urbanbridge');
        $col = (string) config('database.connections.mongodb.collection', 'chat_sessions');

        return "{$db}.{$col}";
    }

    public function getSession(int $userId): array
    {
        if ($this->useMongo()) {
            try {
                $manager = new \MongoDB\Driver\Manager((string) config('database.connections.mongodb.dsn'));
                $query = new \MongoDB\Driver\Query(['user_id' => $userId], ['limit' => 1]);
                $cursor = $manager->executeQuery($this->mongoNamespace(), $query);
                $doc = current($cursor->toArray());

                if ($doc) {
                    return [
                        'messages' => json_decode(json_encode($doc->messages ?? []), true) ?: [],
                        'draft' => json_decode(json_encode($doc->draft ?? []), true) ?: [],
                        'driver' => 'mongodb',
                    ];
                }

                return ['messages' => [], 'draft' => [], 'driver' => 'mongodb'];
            } catch (\Throwable $e) {
                Log::warning('MongoDB chat read failed, falling back to SQL', ['error' => $e->getMessage()]);
            }
        }

        $row = DB::table('chat_sessions')->where('user_id', $userId)->first();

        return [
            'messages' => $row ? (json_decode((string) $row->messages, true) ?: []) : [],
            'draft' => $row ? (json_decode((string) $row->draft, true) ?: []) : [],
            'driver' => 'sql',
        ];
    }

    public function appendTurn(int $userId, string $userMessage, string $aiReply, array $draft): string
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
        // Keep the latest 50 messages per session
        $messages = array_slice($messages, -50);

        if ($this->useMongo()) {
            try {
                $manager = new \MongoDB\Driver\Manager((string) config('database.connections.mongodb.dsn'));
                $bulk = new \MongoDB\Driver\BulkWrite();
                $bulk->update(
                    ['user_id' => $userId],
                    [
                        '$set' => [
                            'user_id' => $userId,
                            'messages' => $messages,
                            'draft' => $draft,
                            'updated_at' => now()->toIso8601String(),
                        ],
                    ],
                    ['upsert' => true]
                );
                $manager->executeBulkWrite($this->mongoNamespace(), $bulk);

                return 'mongodb';
            } catch (\Throwable $e) {
                Log::warning('MongoDB chat write failed, falling back to SQL', ['error' => $e->getMessage()]);
            }
        }

        DB::table('chat_sessions')->updateOrInsert(
            ['user_id' => $userId],
            [
                'messages' => json_encode($messages),
                'draft' => json_encode($draft),
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        return 'sql';
    }

    public function clearSession(int $userId): string
    {
        if ($this->useMongo()) {
            try {
                $manager = new \MongoDB\Driver\Manager((string) config('database.connections.mongodb.dsn'));
                $bulk = new \MongoDB\Driver\BulkWrite();
                $bulk->delete(['user_id' => $userId]);
                $manager->executeBulkWrite($this->mongoNamespace(), $bulk);

                return 'mongodb';
            } catch (\Throwable $e) {
                Log::warning('MongoDB chat delete failed, falling back to SQL', ['error' => $e->getMessage()]);
            }
        }

        DB::table('chat_sessions')->where('user_id', $userId)->delete();

        return 'sql';
    }
}
