# 최소한의 Git & GitHub — 발표하기 전에

[덱](https://vibe-coding.euiyun.com/github/)은 16장이고 혼자 읽으면 15분쯤 걸린다.
발표할 때 바꿀 것과 확인할 것만 여기에 적는다. 자주 쓰는 문장은 덱의 [마지막 카드](https://vibe-coding.euiyun.com/github/#/card)에 모아 두었다.

## 사내 GitHub 주소 바꾸기

덱에 나오는 사내 주소는 변수다. `index.html` 머리 부분의 설정만 고치면 화면과 복사되는 문장이 모두 바뀐다.

```js
window.SEMINAR_CONFIG = {
  GHE_DOMAIN: 'github.company.net',        // 사내 GitHub Enterprise 주소
  PAGES_HOST: 'pages.github.company.net',  // 사내 GitHub Pages 주소
};
```

파일을 고치지 않고 주소 뒤에 붙여도 된다.

```
https://vibe-coding.euiyun.com/github/?ghe=git.acme.io&pages=pages.git.acme.io
```

실제 회사 주소를 넣은 파일은 공개 저장소에 올리지 않는다.

## 확인할 것

- [ ] 참가자가 AI 코딩 도구를 설치하고 로그인까지 했다.
- [ ] 사내 GitHub에 로그인하는 방식을 안다. 덱은 `gh auth login --web`을 쓴다. 막혀 있으면 담당 부서가 안내하는 방식으로 바꿔 말한다.
- [ ] 사내 GitHub Pages가 켜져 있는지, 주소가 어떤 모양인지 하나 열어 봤다.
- [ ] 공개해도 되는 연습 폴더가 있다. 회사 자료로 연습하지 않는다.

## 발표

```bash
npm run dev   # 저장소 맨 위 폴더에서
```

발표자는 `http://localhost:8080/present/`에서 시작하고, 청중에게는 거기 적힌 주소를 알려 준다.
회사 자료를 다루는 기준은 [AI에게 어디까지 맡길까](https://vibe-coding.euiyun.com/trust/)에 있다.
