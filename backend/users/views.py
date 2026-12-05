from django.contrib.auth import login, logout
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from main.api import api_login_required, form_errors, method_not_allowed

from .forms import EditProfileForm

from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.forms import PasswordChangeForm


def me(user):
    if not user.is_authenticated:
        return {"authenticated": False}
    return {
        "authenticated": True,
        "id": user.id,
        "username": user.username,
        "isSuperuser": user.is_superuser,
    }


# The frontend is on another host, so it can't read our csrftoken cookie; it asks for
# the token here and sends it back in the X-CSRFToken header.
@require_GET
@ensure_csrf_cookie
def csrfView(request):
    return JsonResponse({"csrfToken": get_token(request)})


@require_GET
def meView(request):
    return JsonResponse(me(request.user))


@require_POST
def loginView(request):
    form = AuthenticationForm(request, data=request.POST)
    if form.is_valid():
        login(request, form.get_user())
        return JsonResponse(me(request.user))
    return form_errors(form)


@require_POST
def logoutView(request):
    logout(request)
    return JsonResponse(me(request.user))


@require_POST
def register(request):
    form = UserCreationForm(request.POST)
    if form.is_valid():
        user = form.save()
        login(request, user)
        return JsonResponse(me(request.user))
    else:
        event = form.cleaned_data
        if event.get("password1") != event.get("password2"):
            errorMsg = "Passwords do not match"
        else:
            errorMsg = "Username already exists"
        return JsonResponse({"error": errorMsg}, status=400)


@require_POST
@api_login_required
def changePassword(request):
    form = PasswordChangeForm(request.user, request.POST)
    if form.is_valid():
        user = form.save()
        update_session_auth_hash(request, user)  # Important!
        return JsonResponse({"ok": True})
    return form_errors(form)


@api_login_required
def account(request):

    if request.method == "POST":
        form = EditProfileForm(request.POST, instance=request.user)
        if form.is_valid():
            form.save()
            return JsonResponse(me(request.user))
        return form_errors(form)

    if request.method == "GET":
        user = request.user
        return JsonResponse({
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
        })

    return method_not_allowed()
