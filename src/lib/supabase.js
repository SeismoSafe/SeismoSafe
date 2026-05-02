import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://lgwnjkhvmmaphawmdfyo.supabase.co'      
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnd25qa2h2bW1hcGhhd21kZnlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2NzcxOTIsImV4cCI6MjA5MzI1MzE5Mn0.iRRB1yyOiYxQw-rMdOEJ8jWR29vMtfBaQV8yfSK-vcI'         

export const supabase = createClient(supabaseUrl, supabaseKey)