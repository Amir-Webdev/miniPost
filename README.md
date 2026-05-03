# Mini Postman

A personal-use Postman-inspired API client built with:

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn-style local UI components
- Express backend proxy
- localStorage for saved requests, history, and environments

## Features

- Send `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` requests
- Backend proxy to reduce browser CORS problems
- Request params, headers, JSON body, and auth helpers
- Bearer Token and Basic Auth support
- Environment variables such as `{{baseUrl}}`
- Saved named requests
- Request history
- JSON response formatting
- Response status, duration, size, headers, and body

## Requirements

Use a modern Node.js version. Recommended:

- Node.js 20.19+
- or Node.js 22.12+

## Setup

From the project root:

```bash
npm install
```

## Run in Development

```bash
npm run dev
```

Open:

```txt
http://localhost:5173
```

The backend proxy runs on:

```txt
http://localhost:4000
```

## Environment Variables

Copy the server example env file:

```bash
cp server/.env.example server/.env
```

Default values:

```env
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
REQUEST_TIMEOUT_MS=30000
```

## Example Request

The default environment includes:

```txt
baseUrl = https://jsonplaceholder.typicode.com
```

Try:

```txt
GET {{baseUrl}}/posts/1
```

Or:

```txt
POST {{baseUrl}}/posts
```

JSON body:

```json
{
  "title": "Mini Postman",
  "body": "Testing my personal API client",
  "userId": 1
}
```

## Security Notes

This is intended for personal local use.

Tokens, API keys, Basic Auth credentials, saved requests, environments, and history are stored in browser `localStorage`. This is convenient, but it is not secure for shared computers.

Do not deploy the backend proxy publicly without authentication, rate limiting, and URL restrictions. A public open proxy is dangerous.

## Limitations

Version 1 supports JSON request bodies only.

Not yet included:

- form-data
- x-www-form-urlencoded
- file upload
- cookie jar
- collection runner
- pre-request scripts
- test scripts
- team sync
- import/export
