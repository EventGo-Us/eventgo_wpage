<?php
    $api_url = URL_API."Traducciones_web";
    $data = json_encode(['program' => "ref"]);
    $Traducciones = json_decode(API($jwt,$api_url,$data,'GET'), true);

    if (!function_exists('lego_ref_html')) {
        function lego_ref_html($value)
        {
            return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
        }
    }

    if (!function_exists('lego_ref_stars')) {
        function lego_ref_stars($rating)
        {
            $rating = max(0, min(5, (int) round((float) $rating)));
            $stars = '';
            for ($index = 1; $index <= 5; $index++) {
                $stars .= $index <= $rating
                    ? "<span style='color: #f1c40f;'>★</span>"
                    : "<span style='color: #ccc;'>☆</span>";
            }
            return $stars;
        }
    }

     if (!function_exists('ref_get_reviews')) {
        function ref_get_reviews($jwt)
        {
            $response = API($jwt, URL_API . 'google_reviews', '', 'GET');
            $result = json_decode($response, true);

            if (!is_array($result) || json_last_error() !== JSON_ERROR_NONE) {
                error_log('Google reviews API returned an invalid response.');
                return array();
            }

            if (!isset($result['status']) || $result['status'] !== 'success') {
                error_log('Google reviews API request failed: ' . (isset($result['message']) ? $result['message'] : 'Unknown API error.'));
                return array();
            }

            return isset($result['reviews']) && is_array($result['reviews'])
                ? $result['reviews']
                : array();
        }
    }

    $reviews = ref_get_reviews($jwt);
?>
<div class="lego-divider">
        <span>
            <div class="mini-stud" style="background:var(--lego-orange);"></div>
            <div class="mini-stud" style="background:var(--lego-blue);"></div>
            <div class="mini-stud" style="background:var(--lego-red);"></div>
            <div class="mini-stud" style="background:var(--lego-yellow);"></div>
            <div class="mini-stud" style="background:var(--lego-green);"></div>
        </span>
    </div>

    <section class="mb-5 section-brick brick-green">
        <div class="section-studs"></div>
        <div class="container">
            <h2 class="section-title" style="color:var(--lego-yellow);">🟩 <?= Trd(1) ?></h2>
            <p class="section-sub" style="color:rgba(255,255,255,.75);">— opiniones de nuestros constructores —</p>
            <div class="swiper swiperReviews">
                <div class="swiper-wrapper">
                    <?php foreach ($reviews as $review):
                        $author = isset($review['authorAttribution']) ? $review['authorAttribution'] : array();
                        $authorName = isset($author['displayName']) ? $author['displayName'] : 'Anónimo';
                        $authorUrl = isset($author['uri']) ? $author['uri'] : '';
                        $photoUrl = isset($author['photoUri']) ? $author['photoUri'] : '';
                        $rating = isset($review['rating']) ? $review['rating'] : 0;
                        $reviewText = isset($review['text']['text']) ? $review['text']['text'] : '';
                        $reviewDate = isset($review['relativePublishTimeDescription']) ? $review['relativePublishTimeDescription'] : '';
                    ?>
                        <div class="swiper-slide" style="padding-bottom:10px;">
                            <div class="review-card">
                                <div class="card-studs"><div class="stud"></div><div class="stud"></div><div class="stud"></div><div class="stud"></div></div>
                                <div class="stars" style="color:var(--lego-yellow);">
                                    <?= lego_ref_stars($rating) ?>
                                </div>
                                <?php if ($reviewText !== ''): ?>
                                    <p>"<?= nl2br(lego_ref_html($reviewText)) ?>"</p>
                                <?php endif; ?>
                                <?php if ($reviewDate !== ''): ?>
                                    <small class="d-block mb-2"><?= lego_ref_html($reviewDate) ?></small>
                                <?php endif; ?>
                                <h6 style="color:var(--lego-red);">
                                    <?php if ($photoUrl !== ''): ?>
                                        <img src="<?= lego_ref_html($photoUrl) ?>" alt="" loading="lazy" width="32" height="32" class="rounded-circle me-2">
                                    <?php endif; ?>
                                    — <?php if ($authorUrl !== ''): ?>
                                        <a href="<?= lego_ref_html($authorUrl) ?>" target="_blank" rel="noopener noreferrer" style="color:inherit;">
                                            <?= lego_ref_html($authorName) ?>
                                        </a>
                                    <?php else: ?>
                                        <?= lego_ref_html($authorName) ?>
                                    <?php endif; ?> 🧱
                                </h6>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
                <div class="swiper-button-next"></div>
                <div class="swiper-button-prev"></div>
            </div>
        </div>
    </section>