import { createBrowserRouter } from 'react-router';
import MainLayout from '@/layouts/MainLayout';
import ProtectedLayout from '@/layouts/ProtectedLayout';
import Archive from '@/pages/Archive';
import FillSurvey from '@/pages/FillSurvey';
import Home from '@/pages/Home';
import Login from '@/pages/Login';
import NotFound from '@/pages/NotFound';
import OnlinePoll from '@/pages/OnlinePoll';
import PollBuilder from '@/pages/PollBuilder';
import SurveyBank from '@/pages/SurveyBank';
import SurveyBuilder from '@/pages/SurveyBuilder';
import SurveyResults from '@/pages/SurveyResults';
import UserManual from '@/pages/UserManual';
import { redirectIfAuthenticated } from './redirectIfAuthenticated';
import { requireAuth } from './requireAuth';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    errorElement: <NotFound />,
    children: [
      {
        path: 'login',
        element: <Login />,
        loader: redirectIfAuthenticated,
      },
      {
        // Public fill-out page opened from a shared survey link — no login.
        path: 's/:id',
        element: <FillSurvey />,
      },
      {
        element: <ProtectedLayout />,
        loader: requireAuth,
        children: [
          {
            index: true,
            element: <Home />,
          },
          {
            path: 'online-poll',
            element: <OnlinePoll />,
          },
          {
            path: 'survey-bank',
            element: <SurveyBank />,
          },
          {
            path: 'archive',
            element: <Archive />,
          },
          {
            path: 'user-manual',
            element: <UserManual />,
          },
          {
            path: 'surveys/new',
            element: <SurveyBuilder />,
          },
          {
            path: 'surveys/:id/results',
            element: <SurveyResults />,
          },
          {
            path: 'polls/new',
            element: <PollBuilder />,
          },
        ],
      },
    ],
  },
]);
