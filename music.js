(() => {
  'use strict';
  const track = window.GALAXIA.musica;
  const audio = document.getElementById('background-music');
  const button = document.getElementById('music-status');
  const label = document.getElementById('music-label');
  const name = track.titulo + ' — ' + track.artista;
  let enabled = true;
  let videoPlaying = false;
  let pending = false;

  audio.src = track.src;
  audio.loop = true;
  audio.volume = 0.45;

  function render() {
    const playing = !audio.paused && !videoPlaying;
    button.classList.toggle('is-playing', playing);
    label.textContent = playing ? 'Sonando · ' + name :
      videoPlaying ? 'Música en pausa durante el video' :
      enabled ? 'Toca para escuchar · ' + name : 'Música en pausa · ' + name;
    button.setAttribute('aria-label', playing ? 'Pausar música' : 'Reproducir música');
    button.title = playing ? 'Pausar música' : 'Reproducir música';
  }

  function play() {
    if (!enabled || videoPlaying || !audio.paused || pending) return;
    pending = true;
    const attempt = audio.play();
    if (attempt && typeof attempt.then === 'function') {
      attempt.then(() => {
        if (!enabled || videoPlaying) audio.pause();
      }).catch(() => {}).finally(() => {
        pending = false;
        render();
      });
    } else {
      pending = false;
    }
  }

  button.addEventListener('click', () => {
    if (!audio.paused && !videoPlaying) {
      enabled = false;
      audio.pause();
    } else {
      enabled = true;
      play();
    }
    render();
  });
  audio.addEventListener('play', render);
  audio.addEventListener('pause', render);
  audio.addEventListener('error', () => {
    label.textContent = 'No se pudo cargar la música';
    button.classList.remove('is-playing');
  });
  window.addEventListener('galaxy:video-play', () => {
    videoPlaying = true;
    audio.pause();
    render();
  });
  window.addEventListener('galaxy:video-pause', () => {
    videoPlaying = false;
    play();
    render();
  });
  // Los navegadores móviles pueden exigir un primer gesto del usuario.
  document.addEventListener('pointerdown', play, true);
  document.addEventListener('keydown', play, true);
  render();
  play();
})();
