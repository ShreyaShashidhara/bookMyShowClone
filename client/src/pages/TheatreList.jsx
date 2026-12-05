import React, { useEffect, useState } from 'react';
import Modal from 'react-modal';
import { useNavigate, useLocation } from 'react-router-dom';
import { jwtToken } from '../constants/authToken';
import { apiUrl } from "../config/api";
import { getCurrentUser } from '../utils/auth';

const TheatreList = () => {
  const [theatres, setTheatres] = useState([]);
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [newTheatre, setNewTheatre] = useState({
    name: '',
    location: '',
    phone: '',
    email: '',
  });

  const navigate = useNavigate();
  const location = useLocation();
  const getAuthToken = () => localStorage.getItem('token') || jwtToken;

  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.isAdmin === true;
  const isOwnerView = location.pathname.startsWith('/owner');
  // On the owner page, owners see only their own theatres; admins see all.
  const ownerFilter = isOwnerView && !isAdmin && currentUser?.id ? currentUser.id : '';
  const ownsTheatre = (theatre) => isAdmin || String(theatre.owner) === String(currentUser?.id);
  const showsPath = (theatreId) => `${isOwnerView ? '/owner' : '/admin'}/theatres/${theatreId}/shows`;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewTheatre({ ...newTheatre, [name]: value });
  };

  const handleAddTheatre = (e) => {
    e.preventDefault();
    fetch(apiUrl("/api/theatre"), {
      method: "POST",
      body: JSON.stringify(newTheatre),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAuthToken()}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Unable to add theatre');
        }
        return data;
      })
      .then((data) => {
        setTheatres((currentTheatres) => [...currentTheatres, data]);
        setNewTheatre({
          name: '',
          location: '',
          phone: '',
          email: '',
        });
        setModalIsOpen(false);
      })
      .catch((e) => {
        window.alert(e.message);
      });
  };

  useEffect(() => {
    const query = ownerFilter ? `?ownerId=${encodeURIComponent(ownerFilter)}` : '';
    fetch(apiUrl(`/api/theatre${query}`), {
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Unable to load theatres');
        }
        return data;
      })
      .then((data) => setTheatres(data))
      .catch((e) => window.alert(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerFilter]);

  return (
    <div className="min-h-screen p-4 bg-gray-100">
      <div className="max-w-7xl mx-auto bg-white p-8 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-6">Theatres</h2>
        <div className="mb-4 flex justify-between items-center">
          <input
            type="text"
            placeholder="Search by theatre"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline max-w-sm"
          />
          {
            isOwnerView && (
                <button
                    onClick={() => setModalIsOpen(true)}
                    className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                >
                    Add Theatre
                </button>
            )
          }
        </div>
        <table className="min-w-full bg-white">
          <thead>
            <tr>
              <th className="py-2 px-4 border-b border-gray-200">Name</th>
              <th className="py-2 px-4 border-b border-gray-200">Location</th>
              <th className="py-2 px-4 border-b border-gray-200">Phone</th>
              <th className="py-2 px-4 border-b border-gray-200">Email</th>
              <th className="py-2 px-4 border-b border-gray-200">Shows</th>
              <th className="py-2 px-4 border-b border-gray-200">Actions</th>
            </tr>
          </thead>
          <tbody>
            {theatres.map((theatre, index) => (
              <tr key={index}>
                <td className="py-2 px-4 border-b border-gray-200">{theatre.name}</td>
                <td className="py-2 px-4 border-b border-gray-200">{theatre.location}</td>
                <td className="py-2 px-4 border-b border-gray-200">{theatre.phone}</td>
                <td className="py-2 px-4 border-b border-gray-200">{theatre.email}</td>
                <td className="py-2 px-4 border-b border-gray-200">
                  <button
                    onClick={() => navigate(showsPath(theatre._id))}
                    className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                  >
                    Shows
                  </button>
                </td>
                <td className="py-2 px-4 border-b border-gray-200">
                  {isOwnerView ? (
                    ownsTheatre(theatre) && <>
                      <button
                        className="bg-yellow-500 hover:bg-yellow-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline mr-2"
                      >
                        Edit
                      </button>
                      <button
                        className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline mr-2"
                      >
                        Approve
                      </button>
                      <button
                        className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalIsOpen}
        onRequestClose={() => setModalIsOpen(false)}
        contentLabel="Add Theatre"
        className="max-w-lg mx-auto w-96 bg-white p-8 rounded-lg shadow-lg mt-12"
        overlayClassName="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center"
      >
        <h2 className="text-2xl font-bold mb-4">Add Theatre</h2>
        <form onSubmit={handleAddTheatre}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="name">
              Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={newTheatre.name}
              onChange={handleInputChange}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              placeholder="Name"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="location">
              Location
            </label>
            <input
              type="text"
              id="location"
              name="location"
              value={newTheatre.location}
              onChange={handleInputChange}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              placeholder="Location"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="phone">
              Phone
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={newTheatre.phone}
              onChange={handleInputChange}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              placeholder="Phone"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={newTheatre.email}
              onChange={handleInputChange}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              placeholder="Email"
            />
          </div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleAddTheatre}
              className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            >
              Add Theatre
            </button>
            <button
              type="button"
              onClick={() => setModalIsOpen(false)}
              className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default TheatreList;