> [!CAUTION]
> `legacy-python/`은 과거 Python FastAPI 구현을 보관한 디렉터리입니다. 현재 서비스, 배포, 테스트 대상이 아니며 Python 구현은 더 이상 동작하지 않습니다. 현재 실행 대상은 `node/`의 Node.js 서비스입니다.

# BOJ Tier SVG Generator

solved.ac 사용자의 상위 100개 문제 티어를 SVG로 시각화하는 Node.js 서비스입니다. 기존 `GET /api/boj` 경로와 SVG 출력 목적은 유지하며, solved.ac 호출에는 `got-scraping`을 사용합니다.

## 미리보기

```html
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=25&base_color=default">
```

<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=25&base_color=default">

```html
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=bronze">
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=silver">
```

<p align="center">
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=bronze">
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=silver">
</p>

```html
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=gold">
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=platinum">
```

<p align="center">
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=gold">
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=10&base_color=platinum">
</p>

```html
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=25&base_color=diamond">
```

<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=25&base_color=diamond">

```html
<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=25&base_color=ruby">
```

<img src="https://topsolved.mayonedev.com/api/boj?handle=mayone6063&row=25&base_color=ruby">

## 빠른 시작

아래 명령은 모두 저장소 루트에서 실행합니다.

### 설치

```bash
git clone https://github.com/MayoneJY/top-solved.git
cd top-solved
npm --prefix node install
```

### 실행

```bash
SOLVEDAC_CLIENT_ID={client_id} SOLVEDAC_CLIENT_SECRET={client_secret} npm --prefix node run start
```

서버는 기본적으로 `http://localhost:8000`에서 실행됩니다. 다른 포트가 필요하면 `PORT` 환경변수를 지정합니다.

```bash
PORT=3000 npm --prefix node run start
```

### 환경변수

solved.ac API v4는 모든 요청에 앱 자격 증명이 필요합니다. [solved.ac Backstage](https://backstage.solved.ac/developer/apps)에 등록한 앱의 값을 서버 환경변수로 설정합니다.

| 환경변수 | 필수 | 설명 |
|---------|------|------|
| `SOLVEDAC_CLIENT_ID` | 예 | 앱의 Client ID, 모든 solved.ac 요청에 `x-client-id` 헤더로 전송 |
| `SOLVEDAC_CLIENT_SECRET` | 예 | 앱의 Client Secret, 모든 solved.ac 요청에 `x-client-secret` 헤더로 전송 (외부에 노출하지 말 것) |

두 값 중 하나라도 없거나 공백이면 solved.ac를 호출하지 않고 `Unknown` SVG를 반환합니다.

### 테스트

```bash
npm --prefix node test
```

## API 사용법

### 기본 사용

```http
GET /api/boj?handle={사용자핸들}&row={한줄에표시할개수}
```

```md
![top solved](https://topsolved.mayonedev.com/api/boj?handle={boj_id}&row=25)
```

```html
<img src="https://topsolved.mayonedev.com/api/boj?handle={boj_id}&row=25">
```

### 매개변수

| 매개변수 | 타입 | 필수 | 기본값 | 설명 |
|---------|------|------|--------|------|
| `handle` | string | 예 | 없음 | BOJ/solved.ac 사용자 핸들 |
| `row` | int | 예 | 없음 | 한 줄에 표시할 아이콘 개수, 1보다 작으면 1, 25보다 크면 25로 보정 |
| `base_color` | string | 아니오 | 없음 | 배경 그라데이션 기본 색상, `auto`는 사용자 티어 기반 색상 |

### 예시

```bash
curl -i 'http://localhost:8000/api/boj?handle=mayone6063&row=20'
curl -i 'http://localhost:8000/api/boj?handle=mayone6063&row=25&base_color=default'
```

## 색상 테마

`base_color` 매개변수로 배경 그라데이션 색상을 변경할 수 있습니다.

- `auto`
- `default`
- `bronze`
- `silver`
- `gold`
- `platinum`
- `diamond`
- `ruby`

## 구현 메모

- 런타임은 Node.js 20 이상입니다.
- HTTP 서버는 Node 표준 `node:http`를 사용합니다.
- solved.ac API v4의 `GET /api/v4/users/{handle}/top-problems`(상위 100문제)와 `GET /api/v4/users/{handle}`(사용자 프로필)을 `got-scraping`으로 병렬 호출합니다. `handle`은 경로 세그먼트에 맞게 URL 인코딩합니다.
- 모든 solved.ac 요청에 `SOLVEDAC_CLIENT_ID`/`SOLVEDAC_CLIENT_SECRET` 환경변수 값을 `x-client-id`, `x-client-secret` 헤더로 보냅니다.
- 사용자 `tier`가 `null`이면 0으로 처리하고, v4 티어 31(Master)은 `Master`로 표시합니다.
- solved.ac non-200 응답, 네트워크 오류, JSON 형식 오류는 사용자 요청을 500으로 종료하지 않고 `Unknown` SVG로 반환합니다.
- `got-scraping`은 EOL 상태인 패키지입니다. 현재 구현은 요청 기준에 맞춰 `4.2.1`을 사용합니다.

[![Hits](https://hitmeup-backend-593087166771.asia-northeast1.run.app/api/count/increment?url=https%3A%2F%2Fgithub.com%2FMayoneJY%2Ftop-solved&title=hits&title_bg=555555&count_bg=79c83d&edge_flat=false)](https://hitmeup-backend-593087166771.asia-northeast1.run.app)
