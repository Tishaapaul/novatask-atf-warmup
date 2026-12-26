NovaTask – ATF Todo App

NovaTask is a secure, responsive to-do list web application built by Team Nova Minds for the ATF Team Warmup Exercise.

It helps users organize their daily activities by creating custom lists, adding tasks, editing task details, marking tasks as completed, and deleting tasks.

Features

- User registration and login.
- Secure authentication and session management with Supabase.
- Create, rename, and delete custom task lists.
- Add, edit, and delete tasks.
- Mark tasks as completed or active.
- Filter tasks by All, Active, and Completed.
- Organize tasks into custom lists or Uncategorized.
- Store tasks in a Supabase database.
- Responsive interface for desktop and mobile devices.

Technology Stack

- React
- Vite
- Supabase (Authentication and PostgreSQL database)
- Lucide React (icons)
- CSS
- Vercel (deployment and hosting)

Live Application

https://novatask-atf-warmup.vercel.app/

Source Code

https://github.com/Tishaapaul/novatask-atf-warmup

Local Setup

1. Clone the repository:
   
   git clone https://github.com/Tishaapaul/novatask-atf-warmup.git

2. Open the project folder:
   
   cd novatask-atf-warmup

3. Install dependencies:
   
   npm install

4. Create a ".env" file in the project root and add:
   
   VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

5. Start the development server:
   
   npm run dev

6. Build the application for production:
   
   npm run build

Database and Security

NovaTask uses Supabase Authentication to manage user accounts and PostgreSQL to store task information.

Database access is protected using Row Level Security (RLS), with user-specific access policies intended to ensure that authenticated users can access only their own records.

Only the Supabase project URL and public anonymous key should be configured in the frontend environment. Never expose the Supabase service role key in client-side code.

Deployment

The application is deployed using Vercel and connected to the GitHub repository.

The production build is generated using Vite.

Team

Team Nova Minds

Built for the ATF Team Warmup Exercise.
