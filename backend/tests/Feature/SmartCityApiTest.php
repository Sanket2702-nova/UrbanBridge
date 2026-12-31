<?php

namespace Tests\Feature;

use App\Models\Complaint;
use App\Models\Department;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SmartCityApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_api_root_is_online(): void
    {
        $this->getJson('/api')
            ->assertOk()
            ->assertJson(['status' => 'online']);
    }

    public function test_register_login_and_me_flow(): void
    {
        $register = $this->postJson('/api/auth/register', [
            'name' => 'Test Citizen',
            'email' => 'testcitizen@example.com',
            'password' => 'secret123',
            'phone' => '+919999999999',
        ]);

        $register->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('user.role', 'citizen');

        $token = $register->json('token');

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'testcitizen@example.com');

        $this->postJson('/api/auth/login', [
            'email' => 'testcitizen@example.com',
            'password' => 'wrong',
        ])->assertUnauthorized();
    }

    public function test_complaint_lifecycle_and_role_guards(): void
    {
        $citizen = User::where('email', 'citizen@gmail.com')->firstOrFail();
        $officer = User::where('email', 'officer@smartcity.gov')->firstOrFail();
        $admin = User::where('email', 'admin@smartcity.gov')->firstOrFail();
        $dept = Department::where('name', 'road')->firstOrFail();

        $citizenToken = $citizen->createToken('test')->plainTextToken;
        $officerToken = $officer->createToken('test')->plainTextToken;
        $adminToken = $admin->createToken('test')->plainTextToken;

        // Citizen creates a complaint
        $created = $this->withToken($citizenToken)->postJson('/api/complaints', [
            'title' => 'New pothole on highway',
            'description' => 'Very dangerous pothole near metro station',
            'category' => 'road',
            'priority' => 'high',
            'location' => [
                'address' => 'Western Express Highway',
                'latitude' => 19.11,
                'longitude' => 72.85,
            ],
        ]);

        $created->assertCreated()
            ->assertJsonPath('complaint.status', 'pending')
            ->assertJsonPath('complaint.departmentId.name', 'road');

        $complaintId = $created->json('complaint.id');

        // Citizen cannot assign or delete
        $this->withToken($citizenToken)
            ->patchJson("/api/complaints/{$complaintId}/assign", ['officerId' => $officer->id])
            ->assertForbidden();

        $this->withToken($citizenToken)
            ->deleteJson("/api/complaints/{$complaintId}")
            ->assertForbidden();

        // Admin assigns complaint
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->patchJson("/api/complaints/{$complaintId}/assign", [
                'departmentId' => $dept->id,
                'officerId' => $officer->id,
                'priority' => 'critical',
            ])
            ->assertOk()
            ->assertJsonPath('complaint.status', 'assigned')
            ->assertJsonPath('complaint.priority', 'critical');

        // Officer resolves complaint
        $this->app['auth']->forgetGuards();
        $this->withToken($officerToken)
            ->patchJson("/api/complaints/{$complaintId}/status", [
                'status' => 'resolved',
                'completionNotes' => 'Patched with asphalt.',
            ])
            ->assertOk()
            ->assertJsonPath('complaint.status', 'resolved')
            ->assertJsonPath('complaint.resolutionDetails.completionNotes', 'Patched with asphalt.');

        // KPIs endpoint works
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->getJson('/api/complaints/stats/kpis')
            ->assertOk()
            ->assertJsonPath('stats.total', Complaint::count());

        // Admin deletes complaint
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->deleteJson("/api/complaints/{$complaintId}")
            ->assertOk();
    }

    public function test_departments_emergencies_and_ai_endpoints(): void
    {
        $citizen = User::where('email', 'citizen@gmail.com')->firstOrFail();
        $token = $citizen->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/departments')
            ->assertOk()
            ->assertJsonCount(13, 'departments');

        $this->withToken($token)
            ->postJson('/api/emergencies', [
                'emergencyType' => 'ambulance',
                'latitude' => 19.076,
                'longitude' => 72.877,
            ])
            ->assertCreated()
            ->assertJsonPath('emergency.status', 'active');

        $this->withToken($token)
            ->postJson('/api/ai/triage', ['description' => 'Huge pothole causing accident'])
            ->assertOk()
            ->assertJsonPath('classification.category', 'road')
            ->assertJsonPath('classification.priority', 'high');

        $this->withToken($token)
            ->postJson('/api/ai/chatbot', ['message' => 'How long does garbage cleanup take?'])
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    public function test_ai_chatbot_validates_guided_intake_fields(): void
    {
        $citizen = User::where('email', 'citizen@gmail.com')->firstOrFail();
        $token = $citizen->createToken('test')->plainTextToken;

        // 1. Start intake for garbage
        $start = $this->withToken($token)->postJson('/api/ai/chatbot', [
            'message' => 'garbage',
            'draft' => [],
        ])->assertOk();
        $draft = $start->json('draft');
        $this->assertSame('location', $draft['step']);

        // 2. Greeting rejected as location
        $badLoc = $this->withToken($token)->postJson('/api/ai/chatbot', [
            'message' => 'hi',
            'draft' => $draft,
        ])->assertOk();
        $this->assertSame('location', $badLoc->json('draft.step'));
        $this->assertSame('', $badLoc->json('draft.location'));

        // 3. Valid location advances to time
        $goodLoc = $this->withToken($token)->postJson('/api/ai/chatbot', [
            'message' => 'Near Andheri Station West',
            'draft' => $badLoc->json('draft'),
        ])->assertOk();
        $this->assertSame('time', $goodLoc->json('draft.step'));

        // 4. Question rejected as time
        $badTime = $this->withToken($token)->postJson('/api/ai/chatbot', [
            'message' => 'are you sure that is the location',
            'draft' => $goodLoc->json('draft'),
        ])->assertOk();
        $this->assertSame('time', $badTime->json('draft.step'));
        $this->assertSame('', $badTime->json('draft.time'));

        // 5. Valid time advances to details
        $goodTime = $this->withToken($token)->postJson('/api/ai/chatbot', [
            'message' => 'since yesterday morning',
            'draft' => $badTime->json('draft'),
        ])->assertOk();
        $this->assertSame('details', $goodTime->json('draft.step'));

        // 6. Profanity rejected as details
        $badDetails = $this->withToken($token)->postJson('/api/ai/chatbot', [
            'message' => 'fuck off',
            'draft' => $goodTime->json('draft'),
        ])->assertOk();
        $this->assertSame('details', $badDetails->json('draft.step'));
        $this->assertSame('', $badDetails->json('draft.details'));

        // 7. Valid details complete the draft
        $done = $this->withToken($token)->postJson('/api/ai/chatbot', [
            'message' => 'Large pile overflowing onto the footpath with foul smell',
            'draft' => $badDetails->json('draft'),
        ])->assertOk();
        $this->assertTrue($done->json('draft.ready'));
    }
}
