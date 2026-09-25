# Développement local

## Mode de référence : Docker Compose

Docker Compose est le mode normal de développement. Le fichier `compose.yaml`
déclare les quatre services et constitue la source de vérité pour leurs ports :

| Service | Adresse depuis l'hôte | Port du conteneur |
| --- | --- | --- |
| Frontend Vite | `http://localhost:5173` | `5173` |
| Backend Laravel | `http://localhost:8000` | `8000` |
| PostgreSQL | `localhost:5433` | `5432` |
| Redis | `localhost:6380` | `6379` |

Le frontend reçoit `VITE_API_URL=http://localhost:8000`. Le port `8000` est donc
intentionnel et ne doit pas être changé pour contourner un conflit local.

> Ne lancez pas le backend Docker et `php artisan serve` simultanément sur le
> port `8000`. Un seul backend doit répondre au frontend.

## Démarrage déterministe sous Windows

1. Démarrez Docker Desktop et attendez que Docker Engine soit prêt.
2. Dans PowerShell, vérifiez le client **et** la section `Server` :

   ```powershell
   docker version
   ```

   Si le client est affiché mais que la section `Server` échoue avec une erreur
   liée à `dockerDesktopLinuxEngine`, au pipe Docker ou à l'API Docker, le moteur
   n'est pas disponible. Attendez l'état « ready » de Docker Desktop, puis
   relancez `docker version`. Ne modifiez pas l'application pour contourner cet
   état.

3. Placez-vous à la racine du dépôt et contrôlez l'état existant :

   ```powershell
   Set-Location C:\chemin\vers\Multi_Agent_Workforce
   docker compose ps
   ```

   Si `backend` est déjà `Up` et `healthy`, utilisez cette instance. Ne lancez
   pas un second backend hôte.

4. Si le backend Compose n'est pas déjà actif, vérifiez le port `8000` en cas de
   doute, puis démarrez les services :

   ```powershell
   docker compose up -d
   docker compose ps
   ```

   Compose démarre `postgres` et `redis`, attend leurs healthchecks, démarre
   `backend`, attend son healthcheck, puis démarre `frontend`. Les quatre
   services doivent apparaître `Up` et, une fois initialisés, `healthy`.

5. Appliquez les migrations lorsque le schéma doit être initialisé ou mis à
   jour :

   ```powershell
   docker compose exec backend php artisan migrate
   ```

6. Vérifiez que le backend attendu répond :

   ```powershell
   Invoke-RestMethod http://localhost:8000/api/health
   ```

   La réponse attendue contient `status: ok` et
   `service: multi-agent-workforce-api`. Ouvrez ensuite
   <http://localhost:5173>.

Le script non destructif suivant regroupe les contrôles du client Docker, du
moteur, des ports `8000` et `5173`, des processus propriétaires et de Compose :

```powershell
.\scripts\dev-check.ps1
```

Il ne démarre, n'arrête et ne tue aucun processus.

## Diagnostiquer un conflit sur le port 8000

Commencez par vérifier si le backend de ce projet est déjà publié par Docker :

```powershell
docker compose ps
```

Inspectez ensuite les sockets Windows :

```powershell
Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
```

Si cette commande ne retourne rien alors que le port répond, utilisez le repli
suivant, notamment avec Docker Desktop et WSL :

```powershell
netstat -ano | findstr :8000
```

Relevez uniquement le PID d'une ligne `LISTENING`, puis identifiez le processus
avant toute action :

```powershell
Get-Process -Id <PID>
```

Vérifiez qu'il s'agit réellement du processus parasite et qu'il n'appartient
pas à un autre projet. Pour un serveur Laravel hôte confirmé, demandez d'abord
un arrêt normal dans son terminal (`Ctrl+C`). Si ce terminal n'est plus
accessible, arrêtez seulement le PID identifié :

```powershell
Stop-Process -Id <PID>
```

N'utilisez pas `taskkill /IM php.exe /F` : cette commande peut tuer les serveurs
PHP d'autres projets. Le projet ne termine jamais automatiquement un processus.

## Arrêt normal

Depuis la racine du dépôt :

```powershell
docker compose down
```

Cette commande arrête et retire les conteneurs et le réseau du projet tout en
conservant le volume PostgreSQL nommé. `docker compose stop` est utile pour
arrêter temporairement les conteneurs sans les retirer. La suppression des
volumes n'est pas une procédure d'arrêt normale.

## Mode manuel alternatif

Le mode manuel est réservé aux besoins qui nécessitent d'exécuter Laravel ou
Vite directement sur Windows. Arrêtez d'abord les services Docker applicatifs
s'ils sont actifs :

```powershell
docker compose stop frontend backend
```

Vous pouvez utiliser des installations PostgreSQL/Redis locales, ou ne démarrer
que les dépendances Compose :

```powershell
docker compose up -d postgres redis
```

Dans ce second cas, configurez `backend/.env` avec `DB_HOST=127.0.0.1`,
`DB_PORT=5433`, `REDIS_HOST=127.0.0.1` et `REDIS_PORT=6380`. Pour des services
entièrement installés sur l'hôte, utilisez leurs ports réels, habituellement
`5432` et `6379`.

Démarrez ensuite le backend :

```powershell
Set-Location backend
php artisan serve --host=127.0.0.1 --port=8000
```

Puis, dans un second terminal :

```powershell
Set-Location frontend
npm run dev
```

Le frontend manuel reste disponible sur <http://localhost:5173> et cible
`http://localhost:8000`. Avant chaque changement de mode, arrêtez le backend
actuel et répétez le contrôle du port `8000`.

## CORS et Sanctum

La configuration de développement autorise les deux origines frontend
`http://localhost:5173` et `http://127.0.0.1:5173`. Les domaines stateful
Sanctum incluent ces deux hôtes sur `5173` ainsi que le backend sur `8000`. Le
client conserve le même hôte loopback que le navigateur afin que les cookies de
session et XSRF restent cohérents.
