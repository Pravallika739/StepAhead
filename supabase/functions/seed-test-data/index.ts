import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('VITE_SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Test credentials
    const mentors = [
      { email: 'alex.chen@example.com', password: 'mentor123', fullName: 'Dr. Alex Chen', bio: 'Senior Software Architect with 15+ years in distributed systems', hourlyRate: 150 },
      { email: 'sarah.kim@example.com', password: 'mentor123', fullName: 'Sarah Kim', bio: 'ML Engineer specializing in NLP and computer vision', hourlyRate: 175 },
      { email: 'michael.brown@example.com', password: 'mentor123', fullName: 'Michael Brown', bio: 'DevOps expert with extensive cloud infrastructure experience', hourlyRate: 140 },
      { email: 'priya.sharma@example.com', password: 'mentor123', fullName: 'Dr. Priya Sharma', bio: 'Full-stack developer and tech educator with 10+ years experience', hourlyRate: 160 },
      { email: 'james.wilson@example.com', password: 'mentor123', fullName: 'James Wilson', bio: 'Cybersecurity specialist and ethical hacker', hourlyRate: 180 },
      { email: 'bandaru.pravallika@example.com', password: 'mentor123', fullName: 'Bandaru Pravallika', bio: 'Mobile App Development expert specializing in React Native and Flutter', hourlyRate: 165 },
      { email: 'david.rodriguez@example.com', password: 'mentor123', fullName: 'David Rodriguez', bio: 'Frontend architect and UX specialist with focus on performance optimization', hourlyRate: 155 },
      { email: 'aisha.patel@example.com', password: 'mentor123', fullName: 'Dr. Aisha Patel', bio: 'Data Scientist with expertise in statistical modeling and big data analytics', hourlyRate: 170 },
      { email: 'marcus.lee@example.com', password: 'mentor123', fullName: 'Marcus Lee', bio: 'Blockchain developer and Web3 consultant specializing in smart contracts', hourlyRate: 185 },
      { email: 'elena.kovacs@example.com', password: 'mentor123', fullName: 'Elena Kovacs', bio: 'Game developer with 12+ years in Unity and Unreal Engine', hourlyRate: 160 },
      { email: 'raj.kumar@example.com', password: 'mentor123', fullName: 'Raj Kumar', bio: 'Cloud Solutions Architect specializing in serverless and microservices', hourlyRate: 175 },
      { email: 'nina.peterson@example.com', password: 'mentor123', fullName: 'Nina Peterson', bio: 'Product Manager turned technical mentor, specializing in Agile and API design', hourlyRate: 145 },
      { email: 'carlos.mendez@example.com', password: 'mentor123', fullName: 'Carlos Mendez', bio: 'iOS/Swift expert with extensive experience in App Store optimization', hourlyRate: 158 },
      { email: 'yuki.tanaka@example.com', password: 'mentor123', fullName: 'Dr. Yuki Tanaka', bio: 'Database architect specializing in PostgreSQL and query optimization', hourlyRate: 168 },
      { email: 'fatima.ali@example.com', password: 'mentor123', fullName: 'Fatima Ali', bio: 'Quality Assurance lead and test automation specialist with CI/CD expertise', hourlyRate: 152 },
      { email: 'thomas.miller@example.com', password: 'mentor123', fullName: 'Thomas Miller', bio: 'E-commerce platform specialist with focus on scalability and payment systems', hourlyRate: 162 },
    ];

    const juniors = [
      { email: 'junior1@example.com', password: 'junior123', fullName: 'Emma Davis' },
      { email: 'junior2@example.com', password: 'junior123', fullName: 'Lucas Martinez' },
    ];

    const credentials: any[] = [];
    const newMentorProfileIds: string[] = [];

    // Create mentor accounts
    for (const mentor of mentors) {
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: mentor.email,
        password: mentor.password,
        email_confirm: true,
        user_metadata: {
          full_name: mentor.fullName,
          role: 'mentor'
        }
      });

      if (authError) {
        console.error(`Error creating mentor ${mentor.email}:`, authError);
        continue;
      }

      // Create mentor profile
      const { data: profileData, error: profileError } = await supabaseAdmin
        .from('mentor_profiles')
        .insert({
          user_id: authData.user.id,
          bio: mentor.bio,
          hourly_rate: mentor.hourlyRate,
          is_verified: true,
          rating: 4.5 + Math.random() * 0.5,
          total_sessions: Math.floor(Math.random() * 50) + 10
        })
        .select('id')
        .single();

      if (profileError) {
        console.error(`Error creating mentor profile for ${mentor.email}:`, profileError);
        continue;
      }

      if (profileData) {
        newMentorProfileIds.push(profileData.id);
      }

      credentials.push({
        type: 'mentor',
        email: mentor.email,
        password: mentor.password,
        name: mentor.fullName
      });
    }

    // Create junior accounts
    for (const junior of juniors) {
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: junior.email,
        password: junior.password,
        email_confirm: true,
        user_metadata: {
          full_name: junior.fullName,
          role: 'junior'
        }
      });

      if (authError) {
        console.error(`Error creating junior ${junior.email}:`, authError);
        continue;
      }

      credentials.push({
        type: 'junior',
        email: junior.email,
        password: junior.password,
        name: junior.fullName
      });
    }

    // Get skills to assign to mentors
    const { data: skills } = await supabaseAdmin
      .from('skills')
      .select('id')
      .limit(20);

      // Only work with newly created mentor profiles
    if (newMentorProfileIds.length > 0 && skills) {
      // Assign skills to newly created mentors
      for (const profileId of newMentorProfileIds) {
        const numSkills = 3 + Math.floor(Math.random() * 3);
        const mentorSkills = skills.slice(0, numSkills).map(skill => ({
          mentor_id: profileId,
          skill_id: skill.id,
          proficiency_level: ['beginner', 'intermediate', 'expert'][Math.floor(Math.random() * 3)],
          years_of_experience: Math.floor(Math.random() * 10) + 1
        }));

        await supabaseAdmin.from('mentor_skills').insert(mentorSkills);

        // Create time slots for each mentor
        const timeSlots = [];
        const now = new Date();
        for (let i = 1; i <= 10; i++) {
          const startTime = new Date(now);
          startTime.setDate(now.getDate() + i);
          startTime.setHours(9 + (i % 8), 0, 0, 0);
          
          const endTime = new Date(startTime);
          endTime.setHours(startTime.getHours() + 1);

          timeSlots.push({
            mentor_id: profileId,
            start_time: startTime.toISOString(),
            end_time: endTime.toISOString(),
            is_available: true
          });
        }

        await supabaseAdmin.from('time_slots').insert(timeSlots);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Test data seeded successfully',
        credentials
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
