<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = AuditLog::query()->latest();

        if ($request->filled('action') && $request->string('action')->toString() !== 'all') {
            $query->where('action', $request->string('action')->toString());
        }

        $logs = $query->take(100)->get()->map(fn (AuditLog $log) => $log->toApiArray());

        return response()->json([
            'success' => true,
            'logs' => $logs,
        ]);
    }
}
