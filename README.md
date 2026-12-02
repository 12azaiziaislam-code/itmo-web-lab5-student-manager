# Student Management System — Lab 5 (Nuxt 3 SSR + Spring Boot)

Веб-приложение для управления списком студентов в общежитии, перенесённое с Vue 3 SPA (Lab 4) на метафреймворк **Nuxt 3** с поддержкой **Server-Side Rendering (SSR)**, маршрутного **Middleware**, **JWT-аутентификации через Cookies** и кеширования данных.

## Архитектура и стек

- **Frontend:** Nuxt 3 (SSR / Nitro), Vue 3, Pinia (`@pinia/nuxt`)
- **Backend:** Java 17, Spring Boot 3, Spring Security (JWT), jOOQ, Flyway
- **Database:** PostgreSQL 16
- **Infrastructure:** Docker & Docker Compose

### Как работает SSR и взаимодействие с API

1. **Серверный рендеринг (`ssr: true`):** при первом запросе сервер Nuxt (Nitro) проверяет JWT-токен из `Cookie` в `middleware/auth.js`, загружает данные из Java-backend (`http://backend:8080/api` внутри Docker-сети) и отдаёт браузеру готовый HTML.
2. **Клиентская навигация и прокси:** после гидратации (`Hydration`) клиентские запросы идут на относительный путь `/api/**`, который серверный маршрут `frontend/server/api/[...].js` проксирует на Java-backend.
3. **Автоматическое обновление токенов (`Auto Refresh`):** при истечении срока действия `accessToken` слой `useApi.js` автоматически обновляет пару токенов через `POST /api/auth/refresh` (проактивно по `exp` и реактивно при `401`) и повторяет исходный запрос; при невалидном `refreshToken` сессия очищается и выполняется редирект на `/login`.
4. **Разделение прав доступа (RBAC):**
   - `USER` — просмотр, поиск, фильтрация, сортировка, пагинация и страница профиля студента `/students/[id]`.
   - `ADMIN` — полный CRUD (добавление, редактирование, удаление студентов) с точечной инвалидацией кеша (`clearNuxtData` + `refreshNuxtData`).

## Основные маршруты

| Маршрут | Layout | Middleware | Описание |
| :--- | :--- | :--- | :--- |
| `/` | `default` | `auth` | Главная страница со списком студентов (SSR, поиск, фильтры, сортировка, пагинация) |
| `/students/[id]` | `default` | `auth` | Динамическая страница профиля студента с серверной загрузкой и HTTP 404 |
| `/profile` | `default` | `auth` | Профиль текущего пользователя (`GET /api/users/me`) |
| `/login` | `auth` | `guest` | Страница входа |
| `/register` | `auth` | `guest` | Страница регистрации |
| `/*` | — | — | Кастомная страница ошибок `error.vue` (404 / 403 / 500) |

## Запуск через Docker Compose

1. Скопируйте файл переменных окружения и задайте `JWT_SECRET` (минимум 32 символа):

   ```bash
   cp .env.example .env
   ```

2. Соберите и запустите все сервисы (`postgres`, `backend`, `frontend`):

   ```bash
   docker compose up --build -d
   ```

3. Откройте приложение в браузере:

   ```text
   http://localhost:8081
   ```

   *(Порт настраивается переменной `FRONTEND_PORT` в файле `.env`, по умолчанию `8081`.)*

## Локальный запуск для разработки (Frontend)

```bash
cd frontend
npm install
npm run dev
```

Сервер разработки Nuxt будет доступен на `http://localhost:3000`.

## Учётные записи по умолчанию (Flyway `V2`)

- **Администратор (`ADMIN`):** `admin` / `admin123`
- **Пользователь (`USER`):** `student_user` / `user123`
