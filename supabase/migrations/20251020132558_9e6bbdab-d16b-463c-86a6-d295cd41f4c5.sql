-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE user_role AS ENUM ('junior', 'mentor');
CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
CREATE TYPE proficiency_level AS ENUM ('beginner', 'intermediate', 'advanced', 'expert');

-- Profiles table (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Mentor profiles table
CREATE TABLE public.mentor_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  bio TEXT,
  hourly_rate INTEGER CHECK (hourly_rate >= 100 AND hourly_rate <= 400),
  is_verified BOOLEAN DEFAULT FALSE,
  total_sessions INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Skills catalog
CREATE TABLE public.skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  icon TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Mentor skills (many-to-many)
CREATE TABLE public.mentor_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  proficiency_level proficiency_level NOT NULL DEFAULT 'intermediate',
  years_of_experience INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(mentor_id, skill_id)
);

-- Certifications
CREATE TABLE public.certifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  issued_by TEXT,
  issued_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Time slots
CREATE TABLE public.time_slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time)
);

-- Bookings
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(id) ON DELETE CASCADE,
  junior_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  time_slot_id UUID NOT NULL REFERENCES public.time_slots(id) ON DELETE CASCADE UNIQUE,
  status booking_status NOT NULL DEFAULT 'pending',
  amount INTEGER NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS Policies for mentor_profiles
CREATE POLICY "Anyone can view verified mentors" ON public.mentor_profiles FOR SELECT USING (is_verified = true);
CREATE POLICY "Mentors can view own profile" ON public.mentor_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Mentors can update own profile" ON public.mentor_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Mentors can insert own profile" ON public.mentor_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for skills (public read-only)
CREATE POLICY "Anyone can view skills" ON public.skills FOR SELECT USING (true);

-- RLS Policies for mentor_skills
CREATE POLICY "Anyone can view mentor skills" ON public.mentor_skills FOR SELECT USING (true);
CREATE POLICY "Mentors can manage own skills" ON public.mentor_skills FOR ALL USING (
  EXISTS (SELECT 1 FROM public.mentor_profiles WHERE id = mentor_id AND user_id = auth.uid())
);

-- RLS Policies for certifications
CREATE POLICY "Anyone can view certifications" ON public.certifications FOR SELECT USING (true);
CREATE POLICY "Mentors can manage own certifications" ON public.certifications FOR ALL USING (
  EXISTS (SELECT 1 FROM public.mentor_profiles WHERE id = mentor_id AND user_id = auth.uid())
);

-- RLS Policies for time_slots
CREATE POLICY "Anyone can view available slots" ON public.time_slots FOR SELECT USING (is_available = true);
CREATE POLICY "Mentors can view own slots" ON public.time_slots FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.mentor_profiles WHERE id = mentor_id AND user_id = auth.uid())
);
CREATE POLICY "Mentors can manage own slots" ON public.time_slots FOR ALL USING (
  EXISTS (SELECT 1 FROM public.mentor_profiles WHERE id = mentor_id AND user_id = auth.uid())
);

-- RLS Policies for bookings
CREATE POLICY "Users can view own bookings as junior" ON public.bookings FOR SELECT USING (auth.uid() = junior_id);
CREATE POLICY "Mentors can view own bookings" ON public.bookings FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.mentor_profiles WHERE id = mentor_id AND user_id = auth.uid())
);
CREATE POLICY "Juniors can create bookings" ON public.bookings FOR INSERT WITH CHECK (auth.uid() = junior_id);
CREATE POLICY "Users can update own bookings" ON public.bookings FOR UPDATE USING (
  auth.uid() = junior_id OR 
  EXISTS (SELECT 1 FROM public.mentor_profiles WHERE id = mentor_id AND user_id = auth.uid())
);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_mentor_profiles_updated_at BEFORE UPDATE ON public.mentor_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'junior')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert default skills
INSERT INTO public.skills (name, category, icon) VALUES
  ('Web Development', 'Technology', '💻'),
  ('Mobile Development', 'Technology', '📱'),
  ('Data Science', 'Technology', '📊'),
  ('Machine Learning', 'Technology', '🤖'),
  ('UI/UX Design', 'Design', '🎨'),
  ('Graphic Design', 'Design', '🖼️'),
  ('Digital Marketing', 'Marketing', '📢'),
  ('Content Writing', 'Marketing', '✍️'),
  ('Business Analytics', 'Business', '📈'),
  ('Project Management', 'Business', '📋'),
  ('Public Speaking', 'Soft Skills', '🎤'),
  ('Leadership', 'Soft Skills', '👥'),
  ('Finance', 'Business', '💰'),
  ('Photography', 'Creative', '📷'),
  ('Video Editing', 'Creative', '🎬');