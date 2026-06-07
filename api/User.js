on utilise le api.js avec l url: /Administration/User pour récupérer les données de l'utilisateur connecté (via le token d'authentification) et les stocker dans une instance de la classe User. Cette classe peut ensuite être utilisée pour accéder aux informations de l'utilisateur dans toute l'application.

{
    "id": 0,
    "username": "string",
    "realname": "string",
    "firstname": "string",
    "phone": "string",
    "phone2": "string",
    "mobile": "string",
    "emails": [
      {
        "id": 0,
        "email": "string",
        "is_default": true,
        "is_dynamic": true
      }
    ],
    "comment": "string",
    "is_active": true,
    "is_deleted": true,
    "picture": "string",
    "date_password_change": "2026-06-07T17:35:30.083Z",
    "location": {
      "id": 0,
      "name": "string"
    },
    "authtype": 1,
    "last_login": "2026-06-07T17:35:30.083Z",
    "default_profile": {
      "id": 0,
      "name": "string"
    },
    "default_entity": {
      "id": 0,
      "name": "string"
    },
    "date_creation": "2026-06-07T17:35:30.083Z",
    "date_mod": "2026-06-07T17:35:30.083Z",
    "date_sync": "2026-06-07T17:35:30.084Z",
    "title": {
      "id": 0,
      "name": "string"
    },
    "category": {
      "id": 0,
      "name": "string"
    },
    "registration_number": "string",
    "begin_date": "2026-06-07T17:35:30.084Z",
    "end_date": "2026-06-07T17:35:30.084Z",
    "nickname": "string",
    "substitution_start_date": "2026-06-07T17:35:30.084Z",
    "substitution_end_date": "2026-06-07T17:35:30.084Z"
  }