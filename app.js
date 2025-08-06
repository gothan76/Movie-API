const API_KEY = '50be5f0c';
const BASE_URL = 'https://www.omdbapi.com/';

// DOM Elements
const searchBtn = document.getElementById('searchBtn');
const queryInput = document.getElementById('query');
const moviesContainer = document.getElementById('movies');
const movieModal = document.getElementById('movieModal');
const movieDetails = document.getElementById('movieDetails');
const closeModal = document.querySelector('.close');

// Event Listeners
searchBtn.addEventListener('click', searchMovies);
queryInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchMovies();
});
closeModal.addEventListener('click', () => {
    movieModal.style.display = 'none';
});
window.addEventListener('click', (e) => {
    if (e.target === movieModal) {
        movieModal.style.display = 'none';
    }
});

async function fetchMovies(searchTerm) {
    try {
        // Validate search term
        searchTerm = searchTerm.trim();
        if (!searchTerm) {
            throw new Error('Please enter a search term');
        }
        if (searchTerm.length < 2) {
            throw new Error('Search term too short (min 2 characters)');
        }

        // Construct URL
        const params = new URLSearchParams({
            s: searchTerm,
            apikey: API_KEY,
            type: 'movie' // Restrict to movies only
        });
        const url = `${BASE_URL}?${params}`;
        console.log('API Request URL:', url); // Debug log

        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.Response === 'False') {
            // Handle specific API errors
            if (data.Error.includes('IMDb ID') || data.Error.includes('not found')) {
                throw new Error(`No movies found for "${searchTerm}"`);
            }
            throw new Error(data.Error || 'Unknown API error');
        }
        
        // Validate response
        if (!data.Search || !Array.isArray(data.Search)) {
            throw new Error('Invalid API response format');
        }
        
        return data.Search;
    } catch (error) {
        console.error('Fetch error:', error);
        moviesContainer.innerHTML = `<p class="error">${error.message}</p>`;
        return [];
    }
}

async function fetchMovieDetails(imdbID) {
    try {
        const params = new URLSearchParams({
            i: imdbID,
            apikey: API_KEY,
            plot: 'full' // Get full plot details
        });
        const url = `${BASE_URL}?${params}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.Response === 'False') {
            throw new Error(data.Error || 'Movie details not available');
        }
        
        return data;
    } catch (error) {
        console.error('Details error:', error);
        movieDetails.innerHTML = `<p class="error">${error.message}</p>`;
        return null;
    }
}

async function searchMovies() {
    const searchTerm = queryInput.value.trim();
    
    if (!searchTerm) {
        moviesContainer.innerHTML = '<p class="error">Please enter a movie title</p>';
        return;
    }
    
    moviesContainer.innerHTML = '<p class="loading">Searching movies...</p>';
    
    try {
        const movies = await fetchMovies(searchTerm);
        
        if (movies.length === 0) {
            moviesContainer.innerHTML = `<p class="error">No movies found for "${searchTerm}"</p>`;
        } else {
            renderMovies(movies);
        }
    } catch (error) {
        moviesContainer.innerHTML = `<p class="error">${error.message}</p>`;
    }
}

function renderMovies(movies) {
    moviesContainer.innerHTML = '';
    
    movies.forEach(movie => {
        const movieCard = document.createElement('div');
        movieCard.className = 'movie-card';
        movieCard.dataset.imdbid = movie.imdbID;
        
        const poster = movie.Poster !== 'N/A' 
            ? `<img src="${movie.Poster}" alt="${movie.Title}" class="movie-poster">`
            : `<div class="movie-poster placeholder">No Poster Available</div>`;
        
        movieCard.innerHTML = `
            ${poster}
            <div class="movie-info">
                <h3 class="movie-title">${movie.Title}</h3>
                <p class="movie-year">${movie.Year}</p>
            </div>
        `;
        
        movieCard.addEventListener('click', () => showMovieDetails(movie.imdbID));
        moviesContainer.appendChild(movieCard);
    });
}

async function showMovieDetails(imdbID) {
    movieDetails.innerHTML = '<p class="loading">Loading details...</p>';
    movieModal.style.display = 'block';
    
    try {
        const movie = await fetchMovieDetails(imdbID);
        
        if (!movie) {
            movieDetails.innerHTML = '<p class="error">Could not load details</p>';
            return;
        }
        
        const poster = movie.Poster !== 'N/A' 
            ? `<img src="${movie.Poster}" alt="${movie.Title}" class="detail-poster">`
            : `<div class="detail-poster placeholder">No Poster Available</div>`;
        
        movieDetails.innerHTML = `
            <div class="detail-header">
                ${poster}
                <div class="detail-text">
                    <h2 class="detail-title">${movie.Title} (${movie.Year})</h2>
                    <div class="detail-meta">
                        <span>${movie.Rated}</span>
                        <span>${movie.Runtime}</span>
                        <span>${movie.Genre}</span>
                    </div>
                    <p><strong>Director:</strong> ${movie.Director}</p>
                    <p><strong>Actors:</strong> ${movie.Actors}</p>
                    <p><strong>IMDb Rating:</strong> ${movie.imdbRating}</p>
                    <p class="detail-plot"><strong>Plot:</strong> ${movie.Plot}</p>
                </div>
            </div>
        `;
    } catch (error) {
        movieDetails.innerHTML = `<p class="error">${error.message}</p>`;
    }
}