// Public client config for the browser. The anon key is designed to be public;
// row-level security in schema.sql decides what it can read or write.
export function GET() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return Response.json(
    { supabaseUrl, supabaseAnonKey },
    { headers: { "cache-control": "public, max-age=300" } }
  );
}
