import { createClient } from "@supabase/supabase-js";

export const supabase=createClient(
    process.env.SUPABASE_URL !,
    process.env.SUPABASE_SECRET_KEY !,
)


//the URL points to your whole Supabase project, and storage is one part of it. The secret key proves "this request comes from my own server", so only code holding the key can upload to a private bucket
// Line 1: the import.
// import { createClient } from "@supabase/supabase-js";
// It's the same shape as import { NextRequest } from "next/server". It borrows a function called createClient from the package you just installed. That function builds the connection.

// Lines 3 to 6: creating and exporting.
// export const supabase = createClient( url, key );

// createClient(...) is a function call, like any function. It takes two arguments: where your project is (the URL), and the key proving you're allowed in.
// Whatever it returns is the connection object, saved in the variable supabase.
// export makes that variable available to other files, the same way you export GET or POST. Without export, no other file could import it.