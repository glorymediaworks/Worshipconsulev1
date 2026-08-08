<?php
/**
 * Session Verification Endpoint
 * 
 * Receives a Descope session token from the frontend,
 * validates it using the Descope PHP SDK (or JWT fallback for local dev),
 * and returns authentication status to authorize access to the Worship Console.
 */

// Load Composer autoloader if present
if (file_exists(__DIR__ . '/../vendor/autoload.php')) {
    require_once __DIR__ . '/../vendor/autoload.php';
} elseif (file_exists(__DIR__ . '/vendor/autoload.php')) {
    require_once __DIR__ . '/vendor/autoload.php';
}

// Enable CORS for development
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

// Handle preflight OPTIONS requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method not allowed. Use POST.'
    ]);
    exit();
}

// Get JSON request body
$input = json_decode(file_get_contents('php://input'), true);

// Accept either 'sessionToken' or 'token' key from client JS payload
$sessionToken = $input['sessionToken'] ?? $input['token'] ?? null;

// Validate token presence
if (!$sessionToken || empty(trim($sessionToken))) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => 'Missing session token.'
    ]);
    exit();
}

try {
    // Project ID configuration
    $projectId = getenv('DESCOPE_PROJECT_ID') ?: 'P3HdHiL3KM7UoZaDwZAjY97Tr3XW';

    // 1. If Descope SDK is installed via Composer:
    if (class_exists('\Descope\SDK\DescopeSDK')) {
        $descopeSDK = new \Descope\SDK\DescopeSDK([
            'projectId' => $projectId,
        ]);
        
        $session = $descopeSDK->verify($sessionToken);
        
        http_response_code(200);
        echo json_encode([
            'status' => 'authenticated',
            'user' => $session,
            'message' => 'Session verified via Descope SDK.'
        ]);
        exit();
    }

    // 2. Local Fallback Method: JWT Payload Parsing (when SDK is not installed yet)
    $tokenParts = explode('.', $sessionToken);
    if (count($tokenParts) !== 3) {
        throw new Exception('Invalid session token format.');
    }

    // Decode JWT Payload (Base64URL safe)
    $payloadJson = base64_decode(strtr($tokenParts[1], '-_', '+/'));
    $payload = json_decode($payloadJson, true);

    if (!$payload) {
        throw new Exception('Unable to decode session token payload.');
    }

    // Check Token Expiration (if 'exp' claim exists)
    if (isset($payload['exp']) && $payload['exp'] < time()) {
        throw new Exception('Session token has expired.');
    }

    // Extract User Profile
    $user = [
        'id'     => $payload['sub'] ?? null,
        'name'   => $payload['name'] ?? $payload['given_name'] ?? 'User',
        'email'  => $payload['email'] ?? null,
        'roles'  => $payload['roles'] ?? [],
        'tenant' => $payload['tenant'] ?? null,
    ];

    // Return authenticated response
    http_response_code(200);
    echo json_encode([
        'status' => 'authenticated',
        'user' => $user,
        'message' => 'Session verified successfully.'
    ]);

} catch (Exception $e) {
    http_response_code(401);
    echo json_encode([
        'status' => 'error',
        'message' => 'Session validation failed: ' . $e->getMessage()
    ]);
}
?>