class TestDraft:
    async def test_get_draft_empty_on_first_call(self, async_client):
        resp = await async_client.get("/api/draft")
        assert resp.status_code == 200
        data = resp.json()
        assert data["id"] == 1
        assert data["did_today"] == ""
        assert data["diary"] == ""
        assert data["plan"] == ""

    async def test_save_and_retrieve_draft(self, async_client):
        body = {"did_today": "草稿1", "diary": "草稿2", "plan": "草稿3"}
        save = await async_client.put("/api/draft", json=body)
        assert save.status_code == 200
        assert save.json()["did_today"] == "草稿1"

        get = await async_client.get("/api/draft")
        assert get.json()["did_today"] == "草稿1"
        assert get.json()["diary"] == "草稿2"
        assert get.json()["plan"] == "草稿3"

    async def test_partial_update_keeps_other_fields(self, async_client):
        # First save full draft
        await async_client.put("/api/draft", json={
            "did_today": "A", "diary": "B", "plan": "C"
        })
        # Then update only plan
        await async_client.put("/api/draft", json={
            "did_today": "A", "diary": "B", "plan": "新计划"
        })
        get = await async_client.get("/api/draft")
        assert get.json()["did_today"] == "A"
        assert get.json()["diary"] == "B"
        assert get.json()["plan"] == "新计划"

    async def test_empty_body_clears_fields(self, async_client):
        # First save
        await async_client.put("/api/draft", json={
            "did_today": "X", "diary": "Y", "plan": "Z"
        })
        # Send empty body (all defaults to "")
        await async_client.put("/api/draft", json={})
        get = await async_client.get("/api/draft")
        assert get.json()["did_today"] == ""
        assert get.json()["diary"] == ""
        assert get.json()["plan"] == ""
