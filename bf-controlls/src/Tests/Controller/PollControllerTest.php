<?php

namespace BfControlls\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class PollControllerTest extends WebTestCase
{
    public function testIndex(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/poll');

        self::assertResponseIsSuccessful();
    }
}
