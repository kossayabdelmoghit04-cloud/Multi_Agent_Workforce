# Contribuer

## Branches

La branche `main` reste stable. Créez une branche depuis `main` avec le préfixe `feature/` pour une évolution ou `fix/` pour une correction, par exemple `feature/health-page`.

```bash
git switch main
git pull --ff-only
git switch -c feature/nom-court
```

Chaque développeur travaille sur sa propre branche. Il n'y a pas de branche `develop`.

## Commits

Utilisez des messages courts, impératifs et ciblés, idéalement au format Conventional Commits : `feat: add health endpoint`, `fix: handle API timeout`, `docs: explain local setup`, `chore: update tooling`.

## Pull Requests

Poussez la branche, puis ouvrez une Pull Request vers `main`. Décrivez le but, les changements, les validations exécutées et les éventuelles limites. Demandez une revue à l'autre développeur.

Avant fusion, la CI doit réussir, les commentaires de revue doivent être traités, aucun secret ne doit apparaître dans le diff et la documentation doit rester à jour. Fusionnez uniquement après approbation.
