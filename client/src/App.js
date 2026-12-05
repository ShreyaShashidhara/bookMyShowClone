import './App.css';
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import MovieDetail from './pages/MovieDetail';
import Theatres from './pages/Theatres';
import ShowPage from './pages/ShowDetail';
import MovieList from './pages/MovieList';
import TheatreList from './pages/TheatreList';
import ShowsList from './pages/ShowList';
import Bookings from './pages/Bookings';
import Chat from './pages/Chat';
import RequireAuth from './components/RequireAuth';
import RequireRole from './components/RequireRole';

function App() {
  return (
    <Router>
      <Navbar />
      <div className="App">
        <Routes>
          {/* Public: anyone can browse the movie list, log in or sign up */}
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Everything past the movie list needs a logged-in user */}
          <Route element={<RequireAuth />}>
            <Route path="/movie/:movieId" element={<MovieDetail />} />
            <Route path="/movie/:movieId/theatres" element={<Theatres />} />
            <Route path="/movie/:movieId/theatres/:theatreId/shows/:showId" element={<ShowPage />} />

            {/* Admins only */}
            <Route element={<RequireRole roles={['admin']} />}>
              <Route path="/admin/movies" element={<MovieList />} />
              <Route path="/admin/theatres" element={<TheatreList />} />
              <Route path="/admin/theatres/:theatreId/shows" element={<ShowsList />} />
            </Route>

            {/* Theatre owners and admins */}
            <Route element={<RequireRole roles={['admin', 'owner']} />}>
              <Route path="/owner/theatres" element={<TheatreList />} />
              <Route path="/owner/theatres/:theatreId/shows" element={<ShowsList />} />
            </Route>

            <Route path="/profile/bookings" element={<Bookings />} />
            <Route path="/chat" element={<Chat />}></Route>
          </Route>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
