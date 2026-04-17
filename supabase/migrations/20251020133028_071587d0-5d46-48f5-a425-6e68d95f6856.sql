-- Create storage bucket for certifications
INSERT INTO storage.buckets (id, name, public)
VALUES ('certifications', 'certifications', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for certifications bucket
CREATE POLICY "Public access to certifications"
ON storage.objects FOR SELECT
USING (bucket_id = 'certifications');

CREATE POLICY "Authenticated users can upload certifications"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'certifications' AND auth.role() = 'authenticated');