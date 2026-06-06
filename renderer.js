const startInput = document.getElementById('startInput');
const destInput = document.getElementById('destInput');
const searchStartBtn = document.getElementById('searchStartBtn');
const searchDestBtn = document.getElementById('searchDestBtn');
const calculateBtn = document.getElementById('calculateBtn');
const startResults = document.getElementById('startResults');
const destResults = document.getElementById('destResults');
const messageBox = document.getElementById('messageBox');
const resultSection = document.getElementById('resultSection');
const distanceText = document.getElementById('distanceText');
const viewMapLink = document.getElementById('viewMapLink');

let selectedStart = null;
let selectedDest = null;

function setMessage(text, type = 'info') {
  messageBox.textContent = text;
  messageBox.className = `message visible ${type}`;
}

function clearMessage() {
  messageBox.textContent = '';
  messageBox.className = 'message';
}

function createResultItem(place, onSelect) {
  const item = document.createElement('div');
  item.className = 'location-item';
  item.textContent = place.display_name;
  item.addEventListener('click', () => onSelect(place, item));
  return item;
}

function renderPlaceResults(places, target) {
  const container = target === 'start' ? startResults : destResults;
  container.innerHTML = '';
  if (places.length === 0) {
    container.textContent = '검색 결과가 없습니다. 다른 명칭으로 시도해보세요.';
    return;
  }

  places.forEach((place) => {
    const item = createResultItem(place, (selected, element) => {
      if (target === 'start') {
        selectedStart = selected;
        startInput.value = selected.display_name;
        startResults.querySelectorAll('.location-item').forEach((el) => el.classList.remove('selected'));
      } else {
        selectedDest = selected;
        destInput.value = selected.display_name;
        destResults.querySelectorAll('.location-item').forEach((el) => el.classList.remove('selected'));
      }
      element.classList.add('selected');
      clearMessage();
      resultSection.classList.add('hidden');
    });
    container.appendChild(item);
  });
}

async function searchLocation(query, target) {
  if (!query.trim()) {
    setMessage('검색어를 입력해주세요.', 'error');
    return;
  }

  setMessage('장소를 조회 중입니다...', 'info');
  resultSection.classList.add('hidden');

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=ko&q=${encodeURIComponent(query)}`
    );

    if (!response.ok) {
      throw new Error(`검색 서버 응답 에러: ${response.status}`);
    }

    const data = await response.json();
    renderPlaceResults(data, target);

    if (!Array.isArray(data) || data.length === 0) {
      setMessage('검색 결과가 없습니다. 다른 장소명을 입력해보세요.', 'error');
    } else {
      setMessage('검색 결과가 준비되었습니다. 목록에서 장소를 선택하세요.', 'success');
      if (target === 'start') {
        selectedStart = null;
      } else {
        selectedDest = null;
      }
    }
  } catch (error) {
    setMessage(`장소 검색 중 오류가 발생했습니다: ${error.message}`, 'error');
    console.error(error);
  }
}

function degreesToRadians(degrees) {
  return degrees * (Math.PI / 180);
}

function calculateDistance(start, dest) {
  const lat1 = Number(start.lat);
  const lon1 = Number(start.lon);
  const lat2 = Number(dest.lat);
  const lon2 = Number(dest.lon);

  const earthRadiusKm = 6371;
  const dLat = degreesToRadians(lat2 - lat1);
  const dLon = degreesToRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(degreesToRadians(lat1)) *
      Math.cos(degreesToRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function updateMapLink(start, dest) {
  const startCoords = `${start.lat},${start.lon}`;
  const destCoords = `${dest.lat},${dest.lon}`;
  viewMapLink.href = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${startCoords};${destCoords}`;
}

function showResult(distanceKm) {
  distanceText.textContent = `총 거리: ${distanceKm.toFixed(2)} km`;
  resultSection.classList.remove('hidden');
}

function clearSelectionIfInputChanged() {
  if (selectedStart && startInput.value !== selectedStart.display_name) {
    selectedStart = null;
    startResults.querySelectorAll('.location-item').forEach((el) => el.classList.remove('selected'));
  }
  if (selectedDest && destInput.value !== selectedDest.display_name) {
    selectedDest = null;
    destResults.querySelectorAll('.location-item').forEach((el) => el.classList.remove('selected'));
  }
}

function validateSelections() {
  if (!startInput.value.trim() || !destInput.value.trim()) {
    setMessage('출발지와 도착지를 모두 입력해주세요.', 'error');
    return false;
  }
  if (!selectedStart || !selectedDest) {
    setMessage('출발지와 도착지 모두에서 검색 결과를 선택해야 합니다.', 'error');
    return false;
  }
  return true;
}

window.addEventListener('DOMContentLoaded', () => {
  searchStartBtn.addEventListener('click', () => searchLocation(startInput.value, 'start'));
  searchDestBtn.addEventListener('click', () => searchLocation(destInput.value, 'dest'));
  calculateBtn.addEventListener('click', () => {
    clearMessage();
    if (!validateSelections()) return;
    const distanceKm = calculateDistance(selectedStart, selectedDest);
    updateMapLink(selectedStart, selectedDest);
    showResult(distanceKm);
    setMessage('거리가 계산되었습니다. 아래 링크에서 지도를 확인하세요.', 'success');
  });

  startInput.addEventListener('input', () => {
    clearSelectionIfInputChanged();
    resultSection.classList.add('hidden');
  });
  destInput.addEventListener('input', () => {
    clearSelectionIfInputChanged();
    resultSection.classList.add('hidden');
  });
});
