-- AI Study Coach core schema with strict RLS and spaced-repetition tracking

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. study_sets
create table public.study_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  source_mode text not null check (source_mode in ('source_grounded', 'topic_guided')),
  source_title text not null default '',
  source_text text not null default '',
  source_word_count integer not null default 0,
  difficulty text not null default 'intermediate' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  mastery_score numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index study_sets_user_id_idx on public.study_sets(user_id);
create index study_sets_updated_at_idx on public.study_sets(user_id, updated_at desc);

create trigger study_sets_set_updated_at
  before update on public.study_sets
  for each row execute function public.set_updated_at();

alter table public.study_sets enable row level security;

create policy "Users can view own study sets"
  on public.study_sets for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own study sets"
  on public.study_sets for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own study sets"
  on public.study_sets for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own study sets"
  on public.study_sets for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 2. study_concepts
create table public.study_concepts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  name text not null,
  summary text not null,
  source_quote text,
  grounding_status text not null default 'verified' check (grounding_status in ('verified', 'inferred', 'general_knowledge')),
  mastery_level integer not null default 0 check (mastery_level between 0 and 100),
  repetitions integer not null default 0,
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0,
  next_review_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  mistake_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index study_concepts_user_id_idx on public.study_concepts(user_id);
create index study_concepts_study_set_id_idx on public.study_concepts(study_set_id);
create index study_concepts_due_idx on public.study_concepts(study_set_id, next_review_at asc);

create trigger study_concepts_set_updated_at
  before update on public.study_concepts
  for each row execute function public.set_updated_at();

alter table public.study_concepts enable row level security;

create policy "Users can view own study concepts"
  on public.study_concepts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own study concepts"
  on public.study_concepts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own study concepts"
  on public.study_concepts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own study concepts"
  on public.study_concepts for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 3. lessons
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  order_index integer not null default 1,
  title text not null,
  learning_objectives jsonb not null default '[]'::jsonb,
  sections jsonb not null default '[]'::jsonb,
  grounding_report jsonb not null default '{}'::jsonb,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lessons_user_id_idx on public.lessons(user_id);
create index lessons_study_set_id_idx on public.lessons(study_set_id, order_index asc);

create trigger lessons_set_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

alter table public.lessons enable row level security;

create policy "Users can view own lessons"
  on public.lessons for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own lessons"
  on public.lessons for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own lessons"
  on public.lessons for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own lessons"
  on public.lessons for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 4. quiz_questions
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  concept_id uuid references public.study_concepts(id) on delete set null,
  question_type text not null check (question_type in ('mcq', 'short_answer', 'true_false', 'fill_blank')),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  explanation text not null,
  source_quote text,
  grounding_status text not null default 'verified' check (grounding_status in ('verified', 'inferred', 'general_knowledge')),
  times_seen integer not null default 0,
  times_correct integer not null default 0,
  next_due_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index quiz_questions_user_id_idx on public.quiz_questions(user_id);
create index quiz_questions_study_set_id_idx on public.quiz_questions(study_set_id, next_due_at asc);
create index quiz_questions_concept_id_idx on public.quiz_questions(concept_id);

alter table public.quiz_questions enable row level security;

create policy "Users can view own quiz questions"
  on public.quiz_questions for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own quiz questions"
  on public.quiz_questions for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own quiz questions"
  on public.quiz_questions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own quiz questions"
  on public.quiz_questions for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 5. quiz_attempts
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  concept_id uuid references public.study_concepts(id) on delete set null,
  user_answer text not null,
  is_correct boolean not null,
  confidence_rating integer check (confidence_rating between 1 and 4),
  ai_feedback text,
  created_at timestamptz not null default now()
);

create index quiz_attempts_user_id_idx on public.quiz_attempts(user_id);
create index quiz_attempts_study_set_id_idx on public.quiz_attempts(study_set_id, created_at desc);
create index quiz_attempts_question_id_idx on public.quiz_attempts(question_id);
create index quiz_attempts_concept_id_idx on public.quiz_attempts(concept_id);

alter table public.quiz_attempts enable row level security;

create policy "Users can view own quiz attempts"
  on public.quiz_attempts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own quiz attempts"
  on public.quiz_attempts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own quiz attempts"
  on public.quiz_attempts for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 6. assignments
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  title text not null,
  assignment_type text not null check (assignment_type in ('feynman_teachback', 'case_application', 'critical_analysis', 'problem_set')),
  instructions text not null,
  rubric jsonb not null default '[]'::jsonb,
  target_concept_ids jsonb not null default '[]'::jsonb,
  submission_text text,
  status text not null default 'pending' check (status in ('pending', 'submitted', 'graded')),
  score integer check (score between 0 and 100),
  grading_result jsonb,
  submitted_at timestamptz,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index assignments_user_id_idx on public.assignments(user_id);
create index assignments_study_set_id_idx on public.assignments(study_set_id, created_at desc);

create trigger assignments_set_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

alter table public.assignments enable row level security;

create policy "Users can view own assignments"
  on public.assignments for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own assignments"
  on public.assignments for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own assignments"
  on public.assignments for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own assignments"
  on public.assignments for delete to authenticated
  using ((select auth.uid()) = user_id);
