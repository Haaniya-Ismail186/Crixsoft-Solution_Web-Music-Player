// DOM Element Registry
const audioEngine = document.getElementById('audioEngine');
const mainPlayerContainer = document.querySelector('.player-container');
const playlistContainer = document.getElementById('playlistContainer');

const currentCover = document.getElementById('currentCover');
const currentTitle = document.getElementById('currentTitle');
const currentArtist = document.getElementById('currentArtist');
const loadingSpinner = document.getElementById('loadingSpinner');

const btnPlayPause = document.getElementById('btnPlayPause');
const btnPrev = document.getElementById('btnPrev');
const btnNext = document.getElementById('btnNext');
const btnShuffle = document.getElementById('btnShuffle');
const btnRepeat = document.getElementById('btnRepeat');
const btnMute = document.getElementById('btnMute');

const progressBar = document.getElementById('progressBar');
const progressFill = document.getElementById('progressFill');
const currentTimeEl = document.getElementById('currentTime');
const totalDurationEl = document.getElementById('totalDuration');
const progressContainer = document.getElementById('progressContainer');

const volumeBar = document.getElementById('volumeBar');
const volumeFill = document.getElementById('volumeFill');
const searchTrack = document.getElementById('searchTrack');

// Application States Engine
let currentTrackIndex = 0;
let isPlaying = false;
let isShuffle = false;
let isRepeat = false; 
let isMuted = false;
let currentVolumeValue = 0.7;
let filteredSongs = [...songs];

// Initialisation Handler Loop Entry Point
window.addEventListener('DOMContentLoaded', () => {
  renderPlaylist(songs);
  loadSong(songs[currentTrackIndex]);
  audioEngine.volume = currentVolumeValue;
  setupEventHandlers();
});

// Structural Components Assembly Engine (UPDATED WITH FALLBACKS)
function renderPlaylist(tracksArray) {
  playlistContainer.innerHTML = '';
  
  if(tracksArray.length === 0) {
    playlistContainer.innerHTML = `<div style="padding:20px; text-align:center; color:var(--text-muted); font-size:13px;">No tracks found</div>`;
    return;
  }

  tracksArray.forEach((track) => {
    // Locate standard global index matching filtered sets
    const masterIndex = songs.findIndex(s => s.src === track.src);
    
    const trackRow = document.createElement('div');
    trackRow.classList.add('track-item');
    trackRow.setAttribute('data-index', masterIndex);
    if (masterIndex === currentTrackIndex) trackRow.classList.add('active');

    trackRow.innerHTML = `
      <img src="${track.cover}" alt="Cover" class="row-cover" onerror="this.src='https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=50&q=80'">
      <div class="track-info">
        <h4>${track.title}</h4>
        <p>${track.artist}</p>
      </div>
      <div class="track-meta">
        <span class="track-duration">3:45</span>
      </div>
    `;

    // Static duration estimation handler
    const dummyAudio = new Audio(track.src);
    dummyAudio.addEventListener('loadedmetadata', () => {
      const durationSpan = trackRow.querySelector('.track-duration');
      durationSpan.textContent = formatTime(dummyAudio.duration);
    });

    // Directly play via user click gesture to bypass browser block
    trackRow.addEventListener('click', () => {
      currentTrackIndex = masterIndex;
      loadSong(songs[currentTrackIndex]);
      playSong();
    });

    playlistContainer.appendChild(trackRow);
  });
}

// Media Framework Controls Implementations
function loadSong(track) {
  mainPlayerContainer.classList.add('loading');
  audioEngine.src = track.src;
  currentTitle.textContent = track.title;
  currentArtist.textContent = track.artist;
  currentCover.src = track.cover;
  
  currentCover.onerror = () => { currentCover.src = 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300&q=80'; };

  progressBar.value = 0;
  progressFill.style.width = '0%';
  currentTimeEl.textContent = "0:00";
  totalDurationEl.textContent = "0:00";

  if(window.fakePlaybackInterval) {
    clearInterval(window.fakePlaybackInterval);
  }

  highlightCurrentSong();
}

function playSong() {
  mainPlayerContainer.classList.add('playing');
  btnPlayPause.innerHTML = `<i class="fas fa-pause"></i>`;
  isPlaying = true;
  
  audioEngine.play().then(() => {
    mainPlayerContainer.classList.remove('loading');
  }).catch(err => {
    console.log("Local mp3 file missing. Visual fallback active.", err);
    mainPlayerContainer.classList.remove('loading');
    
    if(window.fakePlaybackInterval) clearInterval(window.fakePlaybackInterval);
    
    let fakeCurrentTime = 0;
    const fakeDuration = 225; // Default 3 mins 45 secs
    totalDurationEl.textContent = formatTime(fakeDuration);
    
    window.fakePlaybackInterval = setInterval(() => {
      if (!isPlaying) {
        clearInterval(window.fakePlaybackInterval);
        return;
      }
      fakeCurrentTime++;
      if (fakeCurrentTime > fakeDuration) {
        clearInterval(window.fakePlaybackInterval);
        nextSong();
      } else {
        const percent = (fakeCurrentTime / fakeDuration) * 100;
        progressBar.value = percent;
        progressFill.style.width = `${percent}%`;
        currentTimeEl.textContent = formatTime(fakeCurrentTime);
      }
    }, 1000);
  });
}

function pauseSong() {
  isPlaying = false;
  mainPlayerContainer.classList.remove('playing');
  btnPlayPause.innerHTML = `<i class="fas fa-play"></i>`;
  audioEngine.pause();
  if(window.fakePlaybackInterval) clearInterval(window.fakePlaybackInterval);
}

function nextSong() {
  if (isShuffle) {
    currentTrackIndex = Math.floor(Math.random() * songs.length);
  } else {
    currentTrackIndex++;
    if (currentTrackIndex > songs.length - 1) {
      currentTrackIndex = 0;
    }
  }
  loadSong(songs[currentTrackIndex]);
  playSong();
}

function previousSong() {
  currentTrackIndex--;
  if (currentTrackIndex < 0) {
    currentTrackIndex = songs.length - 1;
  }
  loadSong(songs[currentTrackIndex]);
  playSong();
}

// Tracking Line Progress Subsystems
function updateProgress(e) {
  const { duration, currentTime } = e.srcElement;
  if (!isNaN(duration) && duration > 0) {
    mainPlayerContainer.classList.remove('loading');
    const progressPercent = (currentTime / duration) * 100;
    progressBar.value = progressPercent;
    progressFill.style.width = `${progressPercent}%`;
    currentTimeEl.textContent = formatTime(currentTime);
    totalDurationEl.textContent = formatTime(duration);
  }
}

function setProgress(e) {
  const newPercent = e.target.value;
  if(audioEngine.duration) {
    const targetTime = (newPercent / 100) * audioEngine.duration;
    audioEngine.currentTime = targetTime;
    progressFill.style.width = `${newPercent}%`;
  }
}

// Volume Control Subsystems
function updateVolume(e) {
  const volumeValue = e.target.value;
  audioEngine.volume = volumeValue;
  currentVolumeValue = volumeValue;
  volumeFill.style.width = `${volumeValue * 100}%`;
  
  if (parseFloat(volumeValue) === 0) {
    isMuted = true;
    btnMute.innerHTML = `<i class="fas fa-volume-mute"></i>`;
  } else {
    isMuted = false;
    btnMute.innerHTML = parseFloat(volumeValue) < 0.4 ? `<i class="fas fa-volume-down"></i>` : `<i class="fas fa-volume-up"></i>`;
  }
}

function toggleMute() {
  if (isMuted) {
    audioEngine.volume = currentVolumeValue;
    volumeBar.value = currentVolumeValue;
    volumeFill.style.width = `${currentVolumeValue * 100}%`;
    btnMute.innerHTML = currentVolumeValue < 0.4 ? `<i class="fas fa-volume-down"></i>` : `<i class="fas fa-volume-up"></i>`;
    isMuted = false;
  } else {
    audioEngine.volume = 0;
    volumeBar.value = 0;
    volumeFill.style.width = `0%`;
    btnMute.innerHTML = `<i class="fas fa-volume-mute"></i>`;
    isMuted = true;
  }
}

function highlightCurrentSong() {
  const items = document.querySelectorAll('.track-item');
  items.forEach(item => {
    item.classList.remove('active');
    if (parseInt(item.getAttribute('data-index')) === currentTrackIndex) {
      item.classList.add('active');
      item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });
}

function formatTime(timeInSeconds) {
  if (isNaN(timeInSeconds)) return "0:00";
  const mins = Math.floor(timeInSeconds / 60);
  const secs = Math.floor(timeInSeconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Subsystem Event Registry Wireframes
function setupEventHandlers() {
  btnPlayPause.addEventListener('click', () => isPlaying ? pauseSong() : playSong());
  btnNext.addEventListener('click', nextSong);
  btnPrev.addEventListener('click', previousSong);
  
  audioEngine.addEventListener('timeupdate', updateProgress);
  audioEngine.addEventListener('canplay', () => mainPlayerContainer.classList.remove('loading'));
  audioEngine.addEventListener('waiting', () => mainPlayerContainer.classList.add('loading'));
  
  progressBar.addEventListener('input', setProgress);
  volumeBar.addEventListener('input', updateVolume);
  btnMute.addEventListener('click', toggleMute);

  audioEngine.addEventListener('ended', () => {
    if (isRepeat) {
      audioEngine.currentTime = 0;
      playSong();
    } else {
      nextSong();
    }
  });

  btnShuffle.addEventListener('click', () => {
    isShuffle = !isShuffle;
    btnShuffle.classList.toggle('active', isShuffle);
  });

  btnRepeat.addEventListener('click', () => {
    isRepeat = !isRepeat;
    btnRepeat.classList.toggle('active', isRepeat);
  });

  searchTrack.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    filteredSongs = songs.filter(song => 
      song.title.toLowerCase().includes(searchTerm) || 
      song.artist.toLowerCase().includes(searchTerm)
    );
    renderPlaylist(filteredSongs);
  });

  document.addEventListener('keydown', (e) => {
    if (document.activeElement === searchTrack) return; 
    
    switch (e.code) {
      case 'Space':
        e.preventDefault();
        btnPlayPause.click();
        break;
      case 'ArrowRight':
        nextSong();
        break;
      case 'ArrowLeft':
        previousSong();
        break;
      case 'KeyM':
        toggleMute();
        break;
      case 'KeyS':
        btnShuffle.click();
        break;
      case 'KeyR':
        btnRepeat.click();
        break;
    }
  });
}