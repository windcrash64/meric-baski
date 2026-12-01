import type { APIRoute } from 'astro';
import logo from '../../brand/maven-logo.svg?raw';

export const GET: APIRoute = () => new Response(logo, {
  headers: { 'Content-Type': 'image/svg+xml' },
});
