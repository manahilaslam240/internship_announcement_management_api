
CREATE TABLE internship_announcements
(
   id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),
   title TEXT NOT NULL CHECK (length (trim(title)) > 0),
   body TEXT CHECK (length(trim(body)) > 0),
   track TEXT NOT NULL,
   batch TEXT NOT NULL,
   priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
   status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
   created_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   updated_time TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- *********** giving outer door permission (Grant) first to giver inner door permission (rls)

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.internship_announcements TO anon, authenticated;



--********(row level security) however when it enables rls all access will be blocked by default until we create rules to allow permission***********

   ALTER TABLE internship_announcements ENABLE ROW LEVEL SECURITY;

-- ********** Policy 1: Public / students can only read published announcements *********
   CREATE POLICY "Public read public announcements"
   ON internship_announcements FOR SELECT
   USING (status='published');

-- ********** Policy 2: Admins have full CRUD access (including drafts and archived items) **********

   CREATE POLICY "Admin manages all announcements"
   ON internship_announcements FOR all
   USING ((auth.jwt() ->'app_metadata' ->>'role')='admin')
   WITH CHECK ((auth.jwt() ->'app_metadata' ->>'role')='admin');

