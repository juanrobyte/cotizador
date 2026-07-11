import React from 'react';
import '../styles/Rating.css';

const Rating = ({ rating = 0, numReviews = 0 }) => {
  // Asegurar valores válidos
  const safeRating = Number(rating) || 0;
  const safeReviews = Number(numReviews) || 0;

  // Lógica para las estrellas
  const fullStars = Math.floor(safeRating);
  const decimalPart = safeRating - fullStars;
  const hasHalfStar = decimalPart >= 0.5;

  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <div className="rating">
      <span className="rating-number">{safeRating.toFixed(1)}</span>

      <div className="stars">
        {/* Estrellas completas */}
        {[...Array(fullStars)].map((_, i) => (
          <span key={`full-${i}`} className="star full"></span>
        ))}

        {/* Media estrella */}
        {hasHalfStar && <span className="star half"></span>}

        {/* Estrellas vacías */}
        {[...Array(emptyStars)].map((_, i) => (
          <span key={`empty-${i}`} className="star"></span>
        ))}
      </div>

      <span className="reviews">{safeReviews} Reviews</span>
    </div>
  );
};

export default Rating;
