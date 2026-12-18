
from datetime import datetime

from sqlalchemy import select, func, exists
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

from database.connection import SessionLocal
from database.models import CustomerDB, OrderDB, PaymentDB


MIN_CUSTOMERS = 5
N_CLUSTERS = 3


def get_customer_rfm():
    """
    Calculate RFM metrics using orders with successful payments.
    Each order is counted only once.
    """

    successful_payment = exists(
        select(PaymentDB.id).where(
            PaymentDB.order_id == OrderDB.id,
            func.lower(func.trim(PaymentDB.status)) == "success"
        )
    )

    with SessionLocal() as db:
        results = db.execute(
            select(
                CustomerDB.id.label("customer_id"),
                CustomerDB.name.label("customer_name"),
                func.max(OrderDB.created_at).label("last_purchase"),
                func.count(OrderDB.id).label("frequency"),
                func.sum(OrderDB.total).label("monetary")
            )
            .join(
                OrderDB,
                OrderDB.customer_id == CustomerDB.id
            )
            .where(successful_payment)
            .group_by(CustomerDB.id, CustomerDB.name)
        ).all()

    today = datetime.utcnow()

    customers = []

    for row in results:
        if not row.last_purchase or row.frequency <= 0:
            continue

        recency = max(
            0, (today - row.last_purchase).days
        )

        customers.append({
            "customer_id": row.customer_id,
            "customer_name": row.customer_name,
            "recency": recency,
            "frequency": int(row.frequency),
            "monetary": round(float(row.monetary or 0), 2)
        })

    return customers


def run_customer_segmentation():
    customers = get_customer_rfm()

    customer_count = len(customers)

    if customer_count < MIN_CUSTOMERS:
        return {
            "status": "insufficient_data",
            "message": (
                f"At least {MIN_CUSTOMERS} customers with "
                "successful purchases are required."
            ),
            "eligible_customers": customer_count,
            "required_customers": MIN_CUSTOMERS,
            "segments": []
        }

    # Prepare RFM features
    feature_data = [
        [
            customer["recency"],
            customer["frequency"],
            customer["monetary"]
        ]
        for customer in customers
    ]

    # Scale features before clustering
    scaler = StandardScaler()
    scaled_features = scaler.fit_transform(feature_data)

    cluster_count = min(N_CLUSTERS, customer_count)

    model = KMeans(
        n_clusters=cluster_count,
        random_state=42,
        n_init=10
    )

    cluster_labels = model.fit_predict(scaled_features)

    # Calculate cluster scores:
    # Lower recency and higher frequency/monetary are better.
    cluster_scores = {}

    for cluster_id in range(cluster_count):
        centroid = model.cluster_centers_[cluster_id]

        score = (
            -centroid[0] +
            centroid[1] +
            centroid[2]
        )

        cluster_scores[cluster_id] = score

    ranked_clusters = sorted(
        cluster_scores,
        key=cluster_scores.get
    )

    label_names = {}

    if cluster_count == 3:
        label_names = {
            ranked_clusters[0]: "At Risk",
            ranked_clusters[1]: "Regular",
            ranked_clusters[2]: "High Value"
        }
    elif cluster_count == 2:
        label_names = {
            ranked_clusters[0]: "Regular",
            ranked_clusters[1]: "High Value"
        }

    elif cluster_count == 1:
        label_names = {
            ranked_clusters[0]: "Regular"
        }

    segmented_customers = []

    for customer, cluster_id in zip(
        customers, cluster_labels
    ):
        segmented_customers.append({
            **customer,
            "cluster": int(cluster_id),
            "segment": label_names[int(cluster_id)]
        })

    segment_summary = {}

    for customer in segmented_customers:
        segment = customer["segment"]

        if segment not in segment_summary:
            segment_summary[segment] = {
                "customer_count": 0,
                "total_revenue": 0
            }

        segment_summary[segment]["customer_count"] += 1

        segment_summary[segment]["total_revenue"] += (
            customer["monetary"]
        )

    for segment in segment_summary.values():
        segment["total_revenue"] = round(
            segment["total_revenue"], 2
        )

    return {
        "status": "success",
        "algorithm": "KMeans",
        "features": ["recency", "frequency", "monetary"],
        "eligible_customers": customer_count,
        "number_of_clusters": cluster_count,
        "customers": segmented_customers,
        "segment_summary": segment_summary
    }
