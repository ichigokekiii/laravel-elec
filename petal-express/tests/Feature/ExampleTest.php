<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_root_only_names_the_api(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertExactJson(['message' => 'Petal Express API']);
    }

    public function test_old_blade_pages_are_gone(): void
    {
        foreach (['/login', '/register', '/dashboard', '/profile', '/contact', '/forgot-password'] as $path) {
            $this->get($path)->assertNotFound();
        }
    }
}
