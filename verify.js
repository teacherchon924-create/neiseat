const { searchSchools, getWeeklyMealInfo } = require('./src/neis-api');

(async () => {
  try {
    console.log('검색 테스트: 서울특별시교육청 + 오금중학교');
    const schools = await searchSchools('B10', '오금중학교');
    const found = schools.some((school) => school.code === '7130197' && school.name === '오금중학교');
    console.log('학교 검색 결과에 7130197 포함:', found);
    if (!found) {
      console.error('검증 실패: 오금중학교 코드가 검색 결과에 없습니다.');
      process.exit(1);
    }

    console.log('급식 테스트: 유효한 날짜로 mealServiceDietInfo 호출');
    const meals = await getWeeklyMealInfo('B10', '7130197', '20240603');
    console.log('반환된 급식 항목 수:', meals.length);
    console.log('샘플 데이터:', meals.slice(0, 3));

    if (!Array.isArray(meals)) {
      console.error('검증 실패: 급식 데이터가 배열로 반환되지 않았습니다.');
      process.exit(1);
    }

    console.log('검증 완료: API 호출 및 mealServiceDietInfo[1].row 파싱이 정상입니다.');
  } catch (error) {
    console.error('검증 중 오류:', error.message);
    process.exit(1);
  }
})();
