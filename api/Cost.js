pour recuperer les cookieStore, on utilise api.get(/Assistance/Ticket/idticket/cost) et on a le résultat suivant :

{
    "id": 2,
    "name": "cost",
    "comment": "wfsa",
    "date_begin": "2026-06-06T00:00:00+02:00",
    "date_end": "2026-06-11T00:00:00+02:00",
    "duration": 300,
    "cost_time": 10,
    "cost_fixed": 10,
    "cost_material": 10,
    "ticket": {
      "id": 8,
      "name": "test vue 2"
    },
    "budget": null,
    "entity": {
      "id": 0,
      "name": "Entité racine"
    }
  }