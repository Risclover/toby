from datetime import datetime, timezone

BASE = "/api/notifications"  # MATCH


def _read():
    return datetime.now(timezone.utc)


# ---- UNREAD LIST ----

def test_unread_filter_excludes_read(client, login, admin, make_notification):
    """?unread=true returns only notifications with no read_at."""
    unread = make_notification(admin)
    make_notification(admin, read_at=_read())
    login(admin)

    res = client.get(f"{BASE}?unread=true")

    assert res.status_code == 200
    ids = [n["id"] for n in res.get_json()["items"]]
    assert ids == [unread.id]


def test_unread_false_returns_all(client, login, admin, make_notification):
    """?unread=false behaves like no filter: read and unread both come back."""
    make_notification(admin)
    make_notification(admin, read_at=_read())
    login(admin)

    res = client.get(f"{BASE}?unread=false")

    assert len(res.get_json()["items"]) == 2


def test_missing_param_returns_all(client, login, admin, make_notification):
    """Without the parameter the list is unchanged from before."""
    make_notification(admin)
    make_notification(admin, read_at=_read())
    login(admin)

    res = client.get(BASE)

    assert len(res.get_json()["items"]) == 2


def test_unread_pagination(client, login, admin, make_notification):
    """The cursor pages through unread rows only, and ends with no next cursor."""
    unread_ids = {make_notification(admin).id for _ in range(3)}
    for _ in range(2):
        make_notification(admin, read_at=_read())
    login(admin)

    first = client.get(f"{BASE}?unread=true&limit=2").get_json()
    second = client.get(f"{BASE}?unread=true&limit=2&cursor={first['nextCursor']}").get_json()

    assert len(first["items"]) == 2
    assert first["nextCursor"] is not None
    assert len(second["items"]) == 1
    assert second["nextCursor"] is None
    seen_ids = {n["id"] for n in first["items"] + second["items"]}
    assert seen_ids == unread_ids


def test_unread_list_only_mine(client, login, admin, make_user, make_notification):
    """Another user's unread notifications never appear."""
    bob = make_user("bob")
    make_notification(bob)
    login(admin)

    res = client.get(f"{BASE}?unread=true")

    assert res.get_json()["items"] == []


# ---- UNREAD COUNT ----

def test_unread_count_counts_unread(client, login, admin, make_notification):
    """Counts unread rows and ignores read ones."""
    make_notification(admin)
    make_notification(admin)
    make_notification(admin, read_at=_read())
    login(admin)

    res = client.get(f"{BASE}/unread-count")

    assert res.status_code == 200
    assert res.get_json() == {"count": 2}


def test_unread_count_ignores_seen(client, login, admin, make_notification):
    """Opening the list clears the unseen count but not the unread count."""
    make_notification(admin)
    login(admin)

    client.post(f"{BASE}/seen")

    assert client.get(f"{BASE}/unseen-count").get_json() == {"count": 0}
    assert client.get(f"{BASE}/unread-count").get_json() == {"count": 1}


def test_unread_count_caps_at_21(client, login, admin, make_notification):
    """Past 20 the count stops at 21, enough for the frontend to show "20+"."""
    for _ in range(25):
        make_notification(admin)
    login(admin)

    res = client.get(f"{BASE}/unread-count")

    assert res.get_json() == {"count": 21}


def test_unread_count_only_mine(client, login, admin, make_user, make_notification):
    """Another user's unread notifications aren't counted."""
    bob = make_user("bob")
    make_notification(bob)
    login(admin)

    res = client.get(f"{BASE}/unread-count")

    assert res.get_json() == {"count": 0}


def test_read_all_zeroes_unread(client, login, admin, make_notification):
    """Mark all as read brings the unread count to 0."""
    make_notification(admin)
    make_notification(admin)
    login(admin)

    client.post(f"{BASE}/read-all")

    assert client.get(f"{BASE}/unread-count").get_json() == {"count": 0}