import React, { useEffect, useState } from 'react';
import ReactPaginate from 'react-paginate';
import { jwtToken } from '../constants/authToken';
import { Link } from 'react-router-dom';
import { apiUrl } from "../config/api";
import { isLoggedIn } from "../utils/auth";


const itemsPerPage = 10;

const Home = () => {
  const [movies, setMovies] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [search, setSearch] = useState('');

  const filteredMovies = movies.filter((movie) =>
    movie.title.toLowerCase().includes(search.toLowerCase())
  );

  const pageCount = Math.ceil(filteredMovies.length / itemsPerPage);

  const handlePageClick = (event) => {
    setCurrentPage(event.selected);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const displayMovies = filteredMovies.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage
  );

  useEffect(() => {
    fetch(apiUrl("/api/movie"), {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || jwtToken}`
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Unable to load movies");
        }
        return data;
      })
      .then((data) => setMovies(Array.isArray(data) ? data : []))
      .catch((error) => console.error(error));
  }, []);

  return (
    <div className="min-h-screen p-4 bg-gray-100">
      <div className="max-w-7xl mx-auto bg-white p-8 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-6">Movies</h2>
        {!isLoggedIn() && (
          <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-rose-50 border border-rose-200 px-5 py-3 text-left">
            <p className="text-rose-800 text-sm">
              Browse what's playing, then <strong>log in</strong> to see showtimes and book seats.
            </p>
            <div className="flex gap-2 flex-shrink-0">
              <Link to="/login" className="px-4 py-1.5 rounded-full text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600">
                Log in
              </Link>
              <Link to="/signup" className="px-4 py-1.5 rounded-full text-sm font-semibold border border-rose-300 text-rose-700 hover:bg-rose-100">
                Sign up
              </Link>
            </div>
          </div>
        )}
        <input
          type="text"
          placeholder="Search for movies"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(0);
          }}
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mb-6"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {displayMovies.map((movie) => (
            <Link key={movie._id} to={`/movie/${movie._id}`} className="group">
              <div className="rounded-xl overflow-hidden shadow-md bg-gray-200 aspect-[2/3]">
                <img
                  src={movie.poster}
                  alt={`${movie.title} poster`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-2 font-semibold text-gray-800 leading-snug group-hover:text-rose-600">{movie.title}</h3>
              <p className="text-sm text-gray-500 truncate">{movie.genre?.join(' / ')}</p>
              <p className="text-xs text-gray-400 truncate">{movie.language?.join(', ')}</p>
            </Link>
          ))}
        </div>
        {filteredMovies.length === 0 && movies.length > 0 && (
          <p className="text-center text-gray-500 py-10">No movies match "{search}".</p>
        )}
        <nav className={`mt-8 ${pageCount <= 1 ? "hidden" : ""}`} aria-label="Movie pages">
          <ReactPaginate
            previousLabel={"‹ Previous"}
            nextLabel={"Next ›"}
            breakLabel={"…"}
            pageCount={pageCount}
            marginPagesDisplayed={2}
            pageRangeDisplayed={5}
            onPageChange={handlePageClick}
            forcePage={currentPage}
            containerClassName={"pagination"}
            pageClassName={"page-item"}
            pageLinkClassName={"page-link"}
            previousClassName={"page-item"}
            previousLinkClassName={"page-link"}
            nextClassName={"page-item"}
            nextLinkClassName={"page-link"}
            breakClassName={"page-item break"}
            breakLinkClassName={"page-link"}
            activeClassName={"active"}
            disabledClassName={"disabled"}
          />
        </nav>
      </div>
    </div>
  );
};

export default Home;