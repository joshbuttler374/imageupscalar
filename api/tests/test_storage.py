from app.storage import storage, hash_bytes, make_key


def test_local_storage_roundtrip():
    data = b"hello world"
    h = hash_bytes(data)
    key = make_key("inputs", h, ".bin")
    storage.put_bytes(key, data, "application/octet-stream")
    assert storage.exists(key)
    assert storage.get_bytes(key) == data
    storage.delete([key])
    assert not storage.exists(key)


def test_make_key_shape():
    h = "abcdef0123" * 6 + "abcd"
    key = make_key("outputs", h, ".png")
    assert key.startswith("outputs/ab/cd/")
    assert key.endswith(".png")
