# 🚀 Proje Başlangıç Rehberi

Bu rehber, hiç kodlama veya proje kurulumu tecrübesi olmayan kişiler için en basit ve anlaşılır haliyle hazırlanmıştır. Lütfen adımları sırayla, atlamadan takip edin.

## 📸 Bu Proje Ne Yapar?

OnlyJS boilerplate'i üzerine kurulmuş bir **fotoğraf analizi** uygulamasıdır. Bir fotoğraf yüklersiniz, isterseniz bir soru yazarsınız; [Mastra](https://mastra.ai) ile kurulan VLM (görsel-dil modeli) agent'ı fotoğrafı inceleyip cevap verir.

**Neler yapabilirsiniz?**

- **Fotoğraf analizi:** Fotoğrafın türü, özeti, içindeki nesneler, renkler ve yazılar çıkarılır; cevap yazıldıkça ekranda görünür. Aynı fotoğraf aynı soruyla tekrar yüklenirse kayıtlı sonuç hemen gelir.
- **Sohbet:** Analizin detay sayfasında aynı fotoğraf hakkında soru sormaya devam edebilirsiniz. Sohbet geçmişi saklanır.
- **Geçmişte arama:** "Daha önce zebra fotoğrafı yükledim mi?" gibi sorularda agent, eski analizleriniz arasında anlamca en yakın olanları bulur. Özetler ve fotoğraftaki yazılar parçalara bölünerek (chunking) aranır.
- **Genel özet:** Sohbette "Bütün fotoğraflarımı özetle" yazarsanız analizleriniz gruplar halinde özetlenir, sonra tek özette birleştirilir (map-reduce). Analiz sayısına göre bir iki dakika sürebilir.
- **Güvenlik kontrolleri:** Agent'ı kandırmaya çalışan mesajlar engellenir, cevaplardaki şifre ve anahtarlar gizlenir. Herkes yalnızca kendi analizlerini ve sohbetlerini görür. Yüklenen fotoğraflar boilerplate'in dosya klasöründe rastgele adlarla saklanır; adresini bilen herkes açabilir. Dosya kütüphanesi yetkisi olan kullanıcılar da bütün yüklenen fotoğrafları listeleyebilir.

**Teknik bilgiler:**

- **Model:** [OpenRouter](https://openrouter.ai) üzerinden ücretsiz NVIDIA Nemotron 3.5 Super VL (`.env` dosyasındaki `VLM_MODEL` ile değiştirilebilir)
- **Veritabanı:** PostgreSQL; benzerlik araması için `pgvector` eklentisi, sohbet geçmişi için Mastra Memory
- **API:** `apps/api/src/modules/vlm-analyses` ve `apps/api/src/mastra`
- **Web:** `apps/web/src/features/vlm-analyses` (sağ üst köşeden Türkçe / English seçilebilir)

---

## 🔧 1. Olmazsa Olmaz Programlar (Ön Gereksinimler)

Projeyi bilgisayarınızda çalıştırabilmeniz için ilk olarak şu programları kurmanız gerekiyor:

1. **Bun (Çalıştırma Ortamı)**: Projemizin kalbidir.
   - **Mac/Linux kullanıyorsanız** terminali açıp şunu yapıştırın:
     `curl -fsSL https://bun.sh/install | bash`
   - **Windows kullanıyorsanız** PowerShell'i yönetici olarak açıp şunu yapıştırın:
     `powershell -c "irm bun.sh/install.ps1 | iex"`
   
2. **PostgreSQL + pgvector (Veritabanı)**: Verilerin kaydedileceği yer. Proje, PostgreSQL'in `pgvector` eklentisine ihtiyaç duyar.
   - **En kolay yol:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) kurup açın, sonra terminale şunu yapıştırın. Eklenti hazır gelir, hiçbir dosya değiştirmenize gerek kalmaz:
     `docker run -d --name mastra-vlm-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=onlyjs -p 5432:5432 -v mastra-vlm-db:/var/lib/postgresql pgvector/pgvector:pg18`
   - **PostgreSQL'i kendiniz kurduysanız:** [pgvector kurulum adımlarını](https://github.com/pgvector/pgvector#installation) da uygulayın. Kullanıcı şifresini **`postgres`** yaparsanız ayar dosyasını değiştirmeniz gerekmez.

3. **Git**: Kod klasörünü bilgisayara indirebilmek için.
   - [git-scm.com](https://git-scm.com) adresinden indirip kolayca kurabilirsiniz.

4. **VS Code**: Kodlara bakmak için kullanacağımız editör. (Önerilen)

---

## 📦 2. Adım Adım Kurulum

### Adım 1: Projeyi Bilgisayarınıza İndirin
```bash
git clone https://github.com/ahmetsayran/mastra-vlm.git
cd mastra-vlm
```

### Adım 2: Gerekli Paketleri Yükleyin
Projemizin çalışması için internetteki bazı paketlere ihtiyacı var. Bunları tek bir komutla çekiyoruz:
```bash
bun install
```
*(Bu işlem internet hızınıza bağlı olarak 1-2 dakika sürebilir, bitmesini bekleyin.)*

### Adım 3: Ayar Dosyalarını Hazırlayın
Projeyi, kendi bilgisayarımızda çalışacak şekilde yapılandırmamız lazım. Terminale sırasıyla bunları yapıştırın:
```bash
cp config/apps/api/.env.example config/apps/api/.env
cp config/apps/web/.env.example config/apps/web/.env
```
*(Windows'ta "cp çalışmıyor" hatası alırsanız, klasörün içine girip `.env.example` adlı dosyanın bir kopyasını oluşturup adını `.env` yapabilirsiniz.)*

Ardından `config/apps/api/.env` dosyasını açıp şu satırları doldurun:

- **`OPENROUTER_API_KEY`**: Fotoğraf analizi için gereklidir. [openrouter.ai](https://openrouter.ai) adresinde ücretsiz hesap açıp [Keys](https://openrouter.ai/keys) sayfasından kendi anahtarınızı oluşturun ve `=` işaretinden sonra yapıştırın.
- **`BETTER_AUTH_SECRET`**: Oturum güvenliği için rastgele bir değer. Terminalde şu komutu çalıştırıp çıkan yazıyı `=` işaretinden sonra yapıştırın:
  ```bash
  bun -e "console.log(crypto.randomUUID() + crypto.randomUUID())"
  ```
- **`REDIS_URL`**: Bilgisayarınızda Redis kurulu değilse bu satırı boş bırakın (`REDIS_URL=`). Proje Redis olmadan da çalışır.

> ⚠️ `.env` dosyası kişiseldir ve git'e eklenmez. Anahtarınızı kimseyle paylaşmayın.

### Adım 4: Veritabanını Kurun
Veritabanımızdaki tabloların otomatik oluşması için terminale şu sırayla yazın (Önce PostgreSQL'in bilgisayarınızda çalışıyor olduğundan emin olun!):
```bash
cd packages/database
bun run prisma migrate dev
bun run prisma generate
bun run seeder:run
cd ../..
```
*(`seeder:run` komutu, giriş yapabilmeniz için varsayılan bir yönetici hesabı ve başlangıç verilerini oluşturur.)*

---

## 🎬 3. Projeyi Çalıştırma

Kurulum tamamen bitti! Artık projeyi başlatabiliriz. Ana proje klasöründe terminale şunu yazın:

```bash
bun run dev
```

Ekranda birkaç yazı belirecek ve yeşil yazılar göreceksiniz.
- **Siteye Girmek İçin:** Tarayıcınızda `http://localhost:5173` adresine gidin.
- (Eğer her şey tamamsa karşınıza giriş ekranı çıkacaktır.)
- **Giriş Yapmak İçin:** Seed adımının oluşturduğu varsayılan yönetici hesabını kullanın. E-posta ve şifresi `apps/api/src/seeders/system-initialization.seeder.ts` dosyasında yazar.
- **Fotoğraf Analizi:** Giriş yaptıktan sonra soldaki menüden **Fotoğraf Analizi**'ne tıklayın, **Yeni Analiz** ile bir fotoğraf (JPEG, PNG, WEBP, GIF; en fazla 10MB) yükleyin.
- **Sohbet:** Listeden bir analize tıklayın; detay sayfasındaki **Sohbet** kutusundan fotoğraf hakkında soru sorun.
- **Mastra Studio (isteğe bağlı):** Ajanı tek başına denemek için `cd apps/api && bun run mastra:dev` çalıştırın ve `http://localhost:4111` adresine gidin.

---

## 🚨 4. Hata Çözüm Rehberi (Kurtarıcı Adımlar)

Eğer projenizi çalıştırırken veya kurarken bir şeyler ters giderse **paniğe kapılmayın**. En çok karşılaşılan sorunları nasıl çözeceğiniz aşağıda:

### 💡 "bun install" yaparken hata aldım / Paketler hatalı yüklendi!
Paketler yüklenirken bir şebeke problemi veya uyumsuzluk olmuş olabilir. En etkili çözüm "**Kapatıp Tekrar Açmak / Silip Yüklemek**"tir :)
Projenin ana klasöründeyken terminalde şunları yazarak temizleyip baştan yükleyin:

**Mac/Linux için:**
```bash
rm -rf node_modules
bun install
```

**Windows (PowerShell) için:**
```bash
Remove-Item -Recurse -Force node_modules
bun install
```
*(Bu komutlar eski bozuk kurulumu silerek `bun install` ile en temiz haliyle tekrar yükler.)*

### 💡 "Database Connection" (Veritabanı Bağlantı) Hatası
- PostgreSQL veritabanını kurduğunuzdan ve arka planda açık olduğundan emin olun.
- Şifrenizi kurulumda `postgres` yapmadıysanız, `config/apps/api/.env` dosyasına girip oradaki `postgresql://postgres:postgres@localhost...` yazan kısımdaki ikinci `postgres`'i koyduğunuz kendi şifrenizle değiştirin.

### 💡 'extension "vector" is not available' Hatası
PostgreSQL'inizde `pgvector` eklentisi kurulu değildir. 1. bölümdeki PostgreSQL + pgvector adımını uygulayıp Adım 4'ü tekrar çalıştırın.

### 💡 Fotoğraf analizi çalışmıyor / "istek sınırı doldu" uyarısı
- `config/apps/api/.env` dosyasındaki `OPENROUTER_API_KEY` satırını doldurduğunuzdan emin olun ve projeyi yeniden başlatın.
- OpenRouter'ın ücretsiz modellerinde günlük istek sınırı vardır. Sınır dolduysa ertesi gün tekrar deneyin.
- OpenRouter bir modelin ücretsiz sürümünü kaldırabilir. Bu durumda `VLM_MODEL` satırına [ücretsiz modellerden](https://openrouter.ai/models?max_price=0&input_modalities=image) görsel ve araç (tools) destekleyen birini yazın.

### 💡 "Port 5173 / 3000 is already in use" (Port dolu) Hatası
Arka planda projeyi zaten çalıştırmışsınız veya başka bir program bu kanalları kullanıyor olabilir. Terminal'i tamamen kapatıp yeni bir terminal açarak tekrar deneyin.
