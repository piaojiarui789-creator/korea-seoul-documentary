# 코드로 데이터 다큐멘터리 만들기

[简体中文](tutorial.zh-CN.md) · [English](tutorial.en.md)

4분짜리 《서울공화국》 프로젝트를 바탕으로 자료를 정리하고 지도와 그래프를 애니메이션으로 연결한 뒤 완성본을 검수합니다. 영상은 한국어·영어 자막과 사용 허가를 받은 연주 음악으로 구성되어 있습니다.

## 1. 작업 환경 준비하기

비공개 저장소 접근 권한, `package.json`에서 지원하는 Node.js 버전, npm, Chrome 또는 Remotion용 Chromium이 필요합니다. Apple Silicon Mac에서는 저장소의 Pixi 설정으로 FFmpeg, OpenCV, librosa, GeoPandas 환경을 설치할 수 있습니다.

```bash
git clone https://github.com/piaojiarui789-creator/korea-seoul-documentary.git
cd korea-seoul-documentary
(cd '动画制作工具' && pixi install)
export PATH="$PWD/动画制作工具/.pixi/envs/default/bin:$PATH"
cd Korea-Seoul-Documentary
npm ci
npm run lint
npm run dev
```

`FullFilm`을 선택하면 전체 영상을, `Opening30`을 선택하면 도입부를 볼 수 있습니다. 다른 운영체제에서는 FFmpeg, FFprobe와 필요한 Python 라이브러리를 직접 설치한 뒤 PATH에 추가합니다. [Pixi 설치](https://pixi.sh/latest/installation/) · [도구 환경 설정](../动画制作工具/pixi.toml)

## 2. 통계 자료와 자막 수정하기

검증한 수치와 출처는 `data/verified/film-data.json`에 넣습니다. 장면 순서와 프레임 범위는 `timeline/film.json`에서 관리합니다. `script/opening-30.json`이나 `script/film-scenes.json`을 수정한 뒤 자막과 음원 마스터를 다시 생성합니다.

```bash
python3 tools/prepare-film.py
python3 tools/export-screenplay.py
```

각 수치에 기준 연도와 지역 범위, 통계 정의를 표시합니다. 인구총조사, 주민등록인구, 순이동, 장래 추계는 서로 다른 지표입니다. 지도 외곽선과 도시 위치는 같은 SGIS 투영 좌표를 사용합니다. [자료 출처 및 이용 조건](../Korea-Seoul-Documentary/ATTRIBUTION.md) · [지도 자료 생성 코드](../Korea-Seoul-Documentary/tools/prepare-atlas.py)

## 3. 장면을 잇는 애니메이션 편집하기

`src/WorldSpace.tsx`에서 카메라와 3D 공간을 조정하고, `src/StoryTrack.tsx`에서 장별 타임라인과 경로 전환을 수정합니다. 지도와 그래프는 `src/FilmViews.tsx`와 `src/Charts.tsx`에서 관리합니다. **01:00** 부근에서 신도시 건물 윤곽이 인구 곡선으로 이어지는 장면을 미리 봅니다. **01:33**에는 부산에서 출발하는 이동선이 실제 도시 표시와 만나는지 확인합니다. 연주 음악을 바꾼 뒤에는 `python3 tools/analyze-music.py`로 박자 정보를 갱신할 수 있습니다. [영상 디자인 기록](../Korea-Seoul-Documentary/DESIGN.md)

## 4. 렌더링과 검수

```bash
npm run render:film
python3 tools/conform-and-check-opening.py 240
python3 tools/check-temporal.py --report quality-check/temporal.json
npm run render:segments
python3 tools/check-picture.py
python3 tools/check-sound.py
```

7,200개 프레임의 타임스탬프, 순간 깜빡임, 화면 타일 반복과 최종 음원을 확인합니다. 분할 영상의 첫 프레임과 마지막 프레임도 마스터와 대조합니다. 기술 점검, 출처 검토 및 독립적인 한국어 검수의 진행 상태는 검토 보고서에 기록되어 있습니다. [출시 전 검토](../Korea-Seoul-Documentary/quality-check/RELEASE-REVIEW.md)

## 5. 영상 파일 내려받기

Release에서 완성본과 `video-deliverables.zip`을 내려받습니다. 완성본은 `Korea-Seoul-Documentary/renders/final/`에 저장하고 ZIP은 `Korea-Seoul-Documentary/`에서 풉니다. 압축 파일에는 8개 장별 영상, 표지, 미리 보기와 자막이 있습니다. `SHA256SUMS.txt`로 내려받은 파일을 검증할 수 있습니다. [Release 다운로드](https://github.com/piaojiarui789-creator/korea-seoul-documentary/releases/latest)
