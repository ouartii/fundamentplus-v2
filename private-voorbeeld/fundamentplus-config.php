<?php
// VOORBEELD. Zet een kopie als private/fundamentplus-config.php naast httpdocs in Plesk.
// Nooit echte wachtwoorden in de repo zetten.
return [
    'to'        => 'info@fundamentplus.nl',
    'from'      => 'noreply@fundamentplus.nl',
    'from_name' => 'FundamentPlus website',
    'smtp'      => null, // ['host' => 'mail.fundamentplus.nl', 'port' => 587, 'user' => '', 'pass' => '', 'secure' => 'tls'],

    // Chatbot: vrije vragen via Claude (Anthropic). Zonder sleutel werkt de chatbot met knoppen
    // en zoekt hij zelf in de tekst van de website. Sleutel aanmaken op console.anthropic.com.
    'anthropic' => [
        'api_key'    => '',                 // invullen op de server, nooit in de repo
        'model'      => 'claude-haiku-5-5',
        'max_tokens' => 350,
    ],
    'chat_log' => true,                     // geanonimiseerd logboek in private/chatlogs, 3 maanden bewaard
];
