# Name My Pet (DevOps ETE, Question 3)

Samuel Shine, 2547149, MCA, Christ University.

Suggest pet names and upvote the best ones. Node.js (Express) with MongoDB, built and checked by
GitHub Actions, packaged with Docker and run with Docker Compose.

- Docker Hub: https://hub.docker.com/r/samuelshine/name-my-pet
- CI: `.github/workflows/ci.yml` (runs on every push and on pull requests to main)

## Run

```sh
docker compose up -d        # app on http://localhost:8130, MongoDB on the private network only
docker compose ps
docker compose down         # the mongo-data volume keeps the names
```

## Develop

```sh
npm ci
npm test
npm run build               # syntax check + dist/ with build-info.json
```
