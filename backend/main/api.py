"""Small helpers shared by the JSON views (the frontend is a separate app on GitHub Pages)."""

from functools import wraps

from django.http import JsonResponse


def api_login_required(view):
    """Like @login_required, but answers 401 so the frontend can send you to its login page."""

    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"error": "Not logged in"}, status=401)
        return view(request, *args, **kwargs)

    return wrapper


def method_not_allowed():
    return JsonResponse({"error": "Method not allowed"}, status=405)


def serialize(obj, user):
    """A Team, Player or Goalie as JSON: every field except `users`, plus whether `user` starred it.

    Decimals become strings (Django's JSON encoder), so they keep their stored digits,
    e.g. "0.500".
    """
    data = {}
    for field in obj._meta.concrete_fields:
        if field.name == "users":
            continue
        data[field.name] = getattr(obj, field.attname)
    data["starred"] = bool(obj.users) and user.id in obj.users
    return data


def form_errors(form, status=400, **extra):
    """A bound form's errors as {field: [messages]}, non-field errors under "__all__"."""
    errors = {field: [str(e) for e in errs] for field, errs in form.errors.items()}
    return JsonResponse({"errors": errors, **extra}, status=status)
