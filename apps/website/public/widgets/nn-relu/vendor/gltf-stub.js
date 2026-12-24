export class GLTFLoader {
  load(_url, _ok, _prog, err) {
    if (err) err(new Error("particlesGL models are not used"));
  }
}
