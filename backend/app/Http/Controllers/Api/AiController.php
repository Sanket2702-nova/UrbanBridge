<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Services\ChatHistoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class AiController extends Controller
{
    public function __construct(private readonly ChatHistoryService $chatHistory)
    {
    }
    private const VALID_CATEGORIES = [
        'garbage', 'water', 'road', 'light', 'traffic', 'parking',
        'toilet', 'sewage', 'pollution', 'parks', 'electricity',
        'emergency', 'animal', 'others',
    ];

    public function triage(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'description' => ['required', 'string'],
        ]);

        $description = $validated['description'];
        $apiKey = config('services.gemini.api_key');

        if ($apiKey) {
            try {
                $allowed = implode('", "', self::VALID_CATEGORIES);
                $prompt = sprintf(
                    'You are a Smart City dispatch assistant. Analyze the following grievance: "%s". Respond with a JSON object containing the fields: "category" (must be one of: "%s") and "priority" (must be one of: "critical", "high", "medium", "low"). Give only JSON output.',
                    $description,
                    $allowed
                );

                $response = Http::timeout(10)->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$apiKey}",
                    ['contents' => [['parts' => [['text' => $prompt]]]]]
                );

                $text = $response->json('candidates.0.content.parts.0.text', '');
                $start = strpos($text, '{');
                $end = strrpos($text, '}');

                if ($start !== false && $end !== false) {
                    $parsed = json_decode(substr($text, $start, $end - $start + 1), true);
                    if (is_array($parsed) && isset($parsed['category'], $parsed['priority'])) {
                        $category = in_array($parsed['category'], self::VALID_CATEGORIES, true)
                            ? $parsed['category']
                            : $this->heuristicTriage($description)['category'];
                        $priority = in_array($parsed['priority'], ['critical', 'high', 'medium', 'low'], true)
                            ? $parsed['priority']
                            : 'medium';

                        return response()->json([
                            'success' => true,
                            'classification' => $this->attachDepartment([
                                'category' => $category,
                                'priority' => $priority,
                                'confidence' => 0.95,
                            ]),
                        ]);
                    }
                }
            } catch (\Throwable) {
                // Fall through to local heuristic triage
            }
        }

        return response()->json([
            'success' => true,
            'classification' => $this->attachDepartment($this->heuristicTriage($description)),
        ]);
    }

    public function voiceParse(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'text' => ['required', 'string', 'max:2000'],
            'language' => ['nullable', 'string', 'max:16'],
        ]);

        $rawText = trim($validated['text']);
        $language = $validated['language'] ?? 'en-IN';
        $apiKey = config('services.gemini.api_key');

        if ($apiKey) {
            try {
                $allowed = implode('", "', self::VALID_CATEGORIES);
                $prompt = sprintf(
                    'You are a Smart City civic intake assistant. A citizen spoke a complaint in language "%s": "%s". Translate it into clear English if not already English, and respond ONLY with a JSON object containing: "title" (concise 4-8 word English title), "description" (clear English description preserving all details), "category" (one of: "%s"), and "priority" (one of: "critical", "high", "medium", "low").',
                    $language,
                    $rawText,
                    $allowed
                );

                $response = Http::timeout(10)->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$apiKey}",
                    ['contents' => [['parts' => [['text' => $prompt]]]]]
                );

                $text = $response->json('candidates.0.content.parts.0.text', '');
                $start = strpos($text, '{');
                $end = strrpos($text, '}');

                if ($start !== false && $end !== false) {
                    $parsed = json_decode(substr($text, $start, $end - $start + 1), true);
                    if (is_array($parsed)) {
                        $triage = $this->heuristicTriage(($parsed['description'] ?? '') . ' ' . $rawText);
                        $category = in_array($parsed['category'] ?? '', self::VALID_CATEGORIES, true)
                            ? $parsed['category']
                            : $triage['category'];
                        $priority = in_array($parsed['priority'] ?? '', ['critical', 'high', 'medium', 'low'], true)
                            ? $parsed['priority']
                            : $triage['priority'];

                        return response()->json([
                            'success' => true,
                            'parsed' => [
                                'title' => trim((string) ($parsed['title'] ?? mb_substr($rawText, 0, 60))),
                                'description' => trim((string) ($parsed['description'] ?? $rawText)),
                                'category' => $category,
                                'priority' => $priority,
                                'language' => $language,
                            ],
                        ]);
                    }
                }
            } catch (\Throwable) {
                // Fall through to local multilingual keyword fallback
            }
        }

        $fallback = $this->heuristicTriage($rawText);

        return response()->json([
            'success' => true,
            'parsed' => [
                'title' => mb_substr($rawText, 0, 60),
                'description' => $rawText,
                'category' => $fallback['category'],
                'priority' => $fallback['priority'],
                'language' => $language,
            ],
        ]);
    }

    private function attachDepartment(array $classification): array
    {
        $dept = Department::where('name', $classification['category'])->first();
        if ($dept) {
            $classification['department'] = [
                'id' => $dept->id,
                'name' => $dept->name,
                'headEmail' => $dept->head_email,
                'phone' => $dept->phone,
            ];
        }

        return $classification;
    }

    public function chatHistory(Request $request): JsonResponse
    {
        $session = $this->chatHistory->getSession($request->user()->id);

        return response()->json([
            'success' => true,
            'messages' => $session['messages'],
            'draft' => $session['draft'],
        ]);
    }

    public function clearChatHistory(Request $request): JsonResponse
    {
        $this->chatHistory->clearSession($request->user()->id);

        return response()->json([
            'success' => true,
        ]);
    }

    public function chatbot(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string'],
            'history' => ['nullable', 'array'],
            'draft' => ['nullable', 'array'],
        ]);

        $message = trim($validated['message']);
        $history = is_array($validated['history'] ?? null) ? array_slice($validated['history'], -8) : [];
        $draft = is_array($validated['draft'] ?? null) ? $validated['draft'] : [];
        $apiKey = config('services.gemini.api_key');

        $stateful = $this->handleStatefulIntake($message, $draft);

        if ($apiKey && ! ($stateful['draft']['ready'] ?? false) && empty($stateful['rejected'])) {
            try {
                $contextLines = [];
                foreach ($history as $item) {
                    $speaker = ($item['sender'] ?? 'user') === 'ai' ? 'Assistant' : 'Citizen';
                    $text = trim((string) ($item['text'] ?? ''));
                    if ($text !== '') {
                        $contextLines[] = "{$speaker}: {$text}";
                    }
                }
                $contextText = $contextLines ? "Recent conversation:\n" . implode("\n", $contextLines) . "\n\n" : '';

                $prompt = "You are the Mumbai Smart City AI Virtual Assistant helping a citizen report a civic issue.\n"
                    . $contextText
                    . "Latest citizen message: \"{$message}\"\n"
                    . "Always be helpful, concise (under 5 sentences), and ask for any missing details needed to file a complaint: (1) exact location or nearest landmark, (2) time/duration since the issue started, and (3) brief details or severity (photo/safety hazard). If you already know a detail from the conversation, do not ask for it again.";

                $response = Http::timeout(10)->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$apiKey}",
                    ['contents' => [['parts' => [['text' => $prompt]]]]]
                );

                $reply = trim($response->json('candidates.0.content.parts.0.text', ''));
                if ($reply !== '') {
                    $this->chatHistory->appendTurn($request->user()->id, $message, $reply, $stateful['draft']);

                    return response()->json([
                        'success' => true,
                        'reply' => $reply,
                        'draft' => $stateful['draft'],
                    ]);
                }
            } catch (\Throwable) {
                // Fall through to stateful local intake
            }
        }

        $this->chatHistory->appendTurn($request->user()->id, $message, $stateful['reply'], $stateful['draft']);

        return response()->json([
            'success' => true,
            'reply' => $stateful['reply'],
            'draft' => $stateful['draft'],
        ]);
    }

    private function handleStatefulIntake(string $message, array $draft): array
    {
        $input = strtolower(trim($message));

        if (preg_match('/^(reset|cancel|start over|new|clear)\b/', $input)) {
            return [
                'reply' => 'No problem, I cleared the previous draft. Which civic issue would you like to report or ask about? (e.g., garbage, pothole, water leakage, street light)',
                'draft' => [],
            ];
        }

        if ($this->isAbusive($input)) {
            return [
                'reply' => 'Please keep the message respectful so I can help file your complaint.',
                'draft' => $draft,
                'rejected' => true,
            ];
        }

        if (preg_match('/^(hi|hello|hey|namaste|good\s+(morning|afternoon|evening))\b/', $input) && empty($draft['category'])) {
            return [
                'reply' => "Hello! I can help you report a civic issue or check resolution timelines.\nTell me what's wrong (e.g., garbage, pothole, water leakage, street light), and I'll gather the location, time, and details so you can submit it quickly.",
                'draft' => $draft,
            ];
        }

        if (str_contains($input, 'thank')) {
            return [
                'reply' => "You're welcome! Let me know if you'd like to report another issue or check a department SLA.",
                'draft' => $draft,
            ];
        }

        if ($this->containsAny($input, ['emergency', 'accident', 'fire', 'ambulance', 'sos'])) {
            return [
                'reply' => 'For an active emergency (fire, medical, police, or serious accident), please open the Emergency SOS tab right away to broadcast your live coordinates to dispatch teams.',
                'draft' => $draft,
            ];
        }

        $categoryMeta = [
            'garbage' => ['dept' => 'Sanitation & Waste', 'sla' => '24 hours', 'label' => 'Garbage / Waste'],
            'road' => ['dept' => 'Roads & Highways', 'sla' => '48 hours', 'label' => 'Road / Pothole'],
            'water' => ['dept' => 'Water Supply & Leakage', 'sla' => '12 hours', 'label' => 'Water Leakage'],
            'sewage' => ['dept' => 'Sewage & Drainage', 'sla' => '12 hours', 'label' => 'Sewage / Drainage'],
            'light' => ['dept' => 'Street Lighting', 'sla' => '24–48 hours', 'label' => 'Street Lighting'],
            'traffic' => ['dept' => 'Traffic & Parking', 'sla' => '24 hours', 'label' => 'Traffic / Signal'],
            'parking' => ['dept' => 'Traffic & Parking', 'sla' => '24 hours', 'label' => 'Illegal Parking'],
            'toilet' => ['dept' => 'Public Sanitation', 'sla' => '24 hours', 'label' => 'Public Toilet'],
            'pollution' => ['dept' => 'Environment & Pollution', 'sla' => '24–48 hours', 'label' => 'Pollution'],
            'parks' => ['dept' => 'Parks & Horticulture', 'sla' => '48 hours', 'label' => 'Parks & Trees'],
            'electricity' => ['dept' => 'Power & Electricity', 'sla' => '12–24 hours', 'label' => 'Power / Electricity'],
            'emergency' => ['dept' => 'Fire & Disaster Response', 'sla' => 'Immediate', 'label' => 'Fire / Disaster'],
            'animal' => ['dept' => 'Animal Control & Welfare', 'sla' => '24 hours', 'label' => 'Animal Control'],
        ];

        $detected = $this->heuristicTriage($message);
        if (empty($draft['category']) && $detected['category'] !== 'others') {
            $draft = [
                'category' => $detected['category'],
                'priority' => $detected['priority'],
                'location' => '',
                'time' => '',
                'details' => '',
                'step' => 'location',
                'ready' => false,
            ];
            $meta = $categoryMeta[$draft['category']] ?? ['dept' => 'Municipal Cell', 'sla' => '48 hours', 'label' => ucfirst($draft['category'])];

            // If user already included a fuller sentence with details, capture it
            if (str_word_count($message) >= 5) {
                $draft['details'] = $message;
            }

            return [
                'reply' => "Got it — **{$meta['label']}** issues go to {$meta['dept']} (typical SLA: {$meta['sla']}).\n\nTo help file this properly, please share:\n1. Exact location / street or nearest landmark?\n2. Since when (time or how many hours/days)?\n3. How severe is it (e.g., blocking road, overflowing, foul smell, safety risk)?",
                'draft' => $draft,
            ];
        }

        // Follow-up conversation when a draft category is active
        if (! empty($draft['category']) && empty($draft['ready'])) {
            $step = $draft['step'] ?? 'location';

            if ($step !== 'location' && preg_match('/\b(change|wrong|edit|update|fix)\s+(the\s+)?location\b/', $input)) {
                $draft['location'] = '';
                $draft['step'] = 'location';
                return [
                    'reply' => 'Sure — please share the exact location, street name, or nearest landmark for this issue.',
                    'draft' => $draft,
                    'rejected' => true,
                ];
            }

            if ($this->isGreetingOrFiller($input) || $this->isQuestionOrMeta($message)) {
                return [
                    'reply' => $this->repromptForStep($step, 'That doesn\'t look like the detail I need yet.'),
                    'draft' => $draft,
                    'rejected' => true,
                ];
            }

            if ($step === 'location') {
                $locationError = $this->validateLocation($message);
                if ($locationError !== null) {
                    return [
                        'reply' => $locationError,
                        'draft' => $draft,
                        'rejected' => true,
                    ];
                }

                $draft['location'] = $message;
                $draft['step'] = 'time';
                return [
                    'reply' => "Thanks! I've noted the location as: {$message}.\n\nSince when has this issue been present? (e.g., since 8 AM today, since yesterday, for 3 days)",
                    'draft' => $draft,
                ];
            }

            if ($step === 'time') {
                $timeError = $this->validateTime($message);
                if ($timeError !== null) {
                    return [
                        'reply' => $timeError,
                        'draft' => $draft,
                        'rejected' => true,
                    ];
                }

                $draft['time'] = $message;
                if (! empty($draft['details'])) {
                    $draft['step'] = 'ready';
                    $draft['ready'] = true;
                } else {
                    $draft['step'] = 'details';
                    return [
                        'reply' => "Noted ({$message}).\n\nLastly, please share a few details about severity — e.g., size/impact, safety risk, or if it's blocking traffic or pedestrians.",
                        'draft' => $draft,
                    ];
                }
            } elseif ($step === 'details') {
                $detailsError = $this->validateDetails($message);
                if ($detailsError !== null) {
                    return [
                        'reply' => $detailsError,
                        'draft' => $draft,
                        'rejected' => true,
                    ];
                }

                $draft['details'] = $message;
                $draft['step'] = 'ready';
                $draft['ready'] = true;
            }

            if (! empty($draft['ready'])) {
                $combinedText = "{$draft['category']} {$draft['details']} {$draft['time']}";
                $rechecked = $this->heuristicTriage($combinedText);
                $draft['priority'] = $rechecked['priority'];
                $meta = $categoryMeta[$draft['category']] ?? ['dept' => 'Municipal Cell', 'sla' => '48 hours', 'label' => ucfirst($draft['category'])];
                $draft['title'] = "{$meta['label']} near " . mb_substr($draft['location'], 0, 50);

                return [
                    'reply' => "Thanks — I have everything needed for your complaint:\n• Category: {$meta['label']} ({$meta['dept']})\n• Priority: " . ucfirst($draft['priority']) . "\n• Location: {$draft['location']}\n• Observed since: {$draft['time']}\n• Details: {$draft['details']}\n• Expected SLA: {$meta['sla']}\n\nClick **Submit Complaint** below to file it right away, or type `reset` to start over.",
                    'draft' => $draft,
                ];
            }
        }

        return [
            'reply' => "I'm the Mumbai Smart City AI Assistant. Please tell me the civic issue you're facing (e.g., garbage, pothole, water leakage, sewage, street light, traffic), and I'll ask for the location, time, and details to help you file it.",
            'draft' => $draft,
        ];
    }

    private function isAbusive(string $input): bool
    {
        return (bool) preg_match('/\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|bastard\w*|idiot\w*|stfu|wtf|bs|crap|madarchod|bhenchod|chutiya|gandu|harami)\b/i', $input);
    }

    private function isGreetingOrFiller(string $input): bool
    {
        $clean = trim(preg_replace('/[^\p{L}\p{N}\s]+/u', '', strtolower($input)) ?? '');
        if ($clean === '') {
            return true;
        }

        return (bool) preg_match('/^(hi+|hello+|hey+|helo|namaste|yo|sup|ok+|okay|k|hmm+|hm|yes|yeah|yep|yup|no|nope|nah|idk|na|n\/a|none|test|testing|lol|lmao|asdf+|qwerty|good\s+(morning|afternoon|evening|night)|bye|thanks?)$/i', $clean);
    }

    private function isQuestionOrMeta(string $message): bool
    {
        $trimmed = strtolower(trim($message));
        if (str_ends_with($trimmed, '?')) {
            return true;
        }

        return (bool) preg_match('/^(are you|is this|is that|did you|do you|can you|could you|why |what |who |how |where )/i', $trimmed);
    }

    private function validateLocation(string $message): ?string
    {
        $trimmed = trim($message);
        $letters = preg_match_all('/\p{L}/u', $trimmed);
        $words = preg_split('/\s+/u', $trimmed, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $lower = strtolower($trimmed);

        if (mb_strlen($trimmed) < 4 || $letters < 3) {
            return "Please provide a valid location — e.g., a street name, area, or nearest landmark (like 'Near Andheri Station West' or 'MG Road, Bandra').";
        }

        $vague = ['here', 'there', 'somewhere', 'outside', 'home', 'house', 'road', 'street', 'area', 'city', 'mumbai', 'india', 'near', 'location'];
        if (count($words) === 1 && in_array($lower, $vague, true)) {
            return "That location is too vague. Please include a street name, neighborhood, or nearest landmark (e.g., 'Link Road, Malad West').";
        }

        return null;
    }

    private function validateTime(string $message): ?string
    {
        $lower = strtolower(trim($message));
        $matchesTimePattern = (bool) preg_match(
            '/\b(\d{1,2}(:\d{2})?\s*(am|pm)|\d+\s*(min|mins|minute|minutes|hr|hrs|hour|hours|day|days|week|weeks|month|months|year|years)|today|yesterday|tonight|morning|afternoon|evening|night|last\s+(night|week|month)|since|ago|few\s+(hours|days|weeks)|couple\s+of\s+(hours|days)|just\s+now|always|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i',
            $lower
        );

        if (! $matchesTimePattern || mb_strlen($lower) < 3) {
            return "Please tell me roughly when this issue started — e.g., 'since 8 AM today', 'since yesterday', or 'for 3 days'.";
        }

        return null;
    }

    private function validateDetails(string $message): ?string
    {
        $trimmed = trim($message);
        $words = preg_split('/\s+/u', $trimmed, -1, PREG_SPLIT_NO_EMPTY) ?: [];

        if (mb_strlen($trimmed) < 10 || count($words) < 3) {
            return "Please share a bit more detail about the issue or severity (e.g., 'overflowing garbage blocking the footpath with a foul smell').";
        }

        return null;
    }

    private function repromptForStep(string $step, string $prefix): string
    {
        return match ($step) {
            'location' => "{$prefix}\n\nPlease share the exact location, street name, or nearest landmark (e.g., 'Outside Andheri West station').",
            'time' => "{$prefix}\n\nSince when has this issue been present? (e.g., 'since 8 AM today', 'since yesterday', 'for 3 days')",
            default => "{$prefix}\n\nPlease briefly describe the severity or impact (e.g., 'large pile blocking the footpath and causing foul smell').",
        };
    }

    private function heuristicTriage(string $description): array
    {
        $text = strtolower($description);

        if ($this->containsAny($text, ['garbage', 'grabage', 'garbge', 'trash', 'dump', 'rubbish', 'dustbin', 'clean', 'waste', 'कचरा', 'गंदगी', 'કચરો'])) {
            return ['category' => 'garbage', 'priority' => 'medium', 'confidence' => 0.92];
        }
        if ($this->containsAny($text, ['pothole', 'pothol', 'road', 'crack', 'highway', 'सड़क', 'गड्ढा', 'रस्ता', 'खड्डा', 'રસ્તો', 'ખાડો'])) {
            $isHigh = $this->containsAny($text, ['accident', 'dangerous', 'broke', 'दुर्घटना', 'अपघात']);
            return ['category' => 'road', 'priority' => $isHigh ? 'high' : 'medium', 'confidence' => 0.88];
        }
        if ($this->containsAny($text, ['water', 'leakage', 'pipe', 'flood', 'drain', 'leak', 'पानी', 'पाणी', 'पाइप', 'પાણી'])) {
            $isCritical = $this->containsAny($text, ['flooding', 'burst', 'बाढ़', 'पूर']);
            return ['category' => 'water', 'priority' => $isCritical ? 'critical' : 'high', 'confidence' => 0.90];
        }
        if ($this->containsAny($text, ['light', 'dark', 'bulb', 'streetlight', 'लाइट', 'बत्ती', 'अंधेरा', 'अंधार', 'લાઇટ'])) {
            return ['category' => 'light', 'priority' => 'medium', 'confidence' => 0.85];
        }
        if ($this->containsAny($text, ['traffic', 'trafic', 'signal', 'jam', 'car'])) {
            return ['category' => 'traffic', 'priority' => 'medium', 'confidence' => 0.87];
        }
        if ($this->containsAny($text, ['parking', 'illegal park', 'no parking', 'parked', 'vehicle', 'blocking'])) {
            return ['category' => 'parking', 'priority' => 'low', 'confidence' => 0.80];
        }
        if ($this->containsAny($text, ['toilet', 'smell', 'washroom', 'dirty'])) {
            return ['category' => 'toilet', 'priority' => 'low', 'confidence' => 0.83];
        }
        if ($this->containsAny($text, ['sewage', 'sewag', 'drainage', 'gutters', 'gutter'])) {
            return ['category' => 'sewage', 'priority' => 'high', 'confidence' => 0.89];
        }
        if ($this->containsAny($text, ['pollution', 'smoke', 'chemical', 'industry'])) {
            return ['category' => 'pollution', 'priority' => 'high', 'confidence' => 0.86];
        }
        if ($this->containsAny($text, ['tree', 'garden', 'park', 'branch', 'horticulture', 'fallen tree'])) {
            return ['category' => 'parks', 'priority' => 'medium', 'confidence' => 0.84];
        }
        if ($this->containsAny($text, ['electricity', 'power', 'wire', 'cable', 'transformer', 'outage', 'blackout', 'shock'])) {
            $isCritical = $this->containsAny($text, ['spark', 'shock', 'live wire', 'fire']);
            return ['category' => 'electricity', 'priority' => $isCritical ? 'critical' : 'high', 'confidence' => 0.91];
        }
        if ($this->containsAny($text, ['fire', 'collapse', 'earthquake', 'emergency', 'hazard', 'gas leak'])) {
            return ['category' => 'emergency', 'priority' => 'critical', 'confidence' => 0.94];
        }
        if ($this->containsAny($text, ['dog', 'stray', 'animal', 'cattle', 'cow', 'snake', 'monkey', 'bite'])) {
            $isHigh = $this->containsAny($text, ['bite', 'attack', 'snake', 'aggressive']);
            return ['category' => 'animal', 'priority' => $isHigh ? 'high' : 'medium', 'confidence' => 0.87];
        }

        return ['category' => 'others', 'priority' => 'low', 'confidence' => 0.50];
    }

    private function containsAny(string $haystack, array $needles): bool
    {
        foreach ($needles as $needle) {
            if (str_contains($haystack, $needle)) {
                return true;
            }
        }

        return false;
    }
}
