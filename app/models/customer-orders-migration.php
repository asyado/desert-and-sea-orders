<?php
declare(strict_types=1);
function migrateCustomerOrders(?PDO $database = null): bool
{
    $database ??= getDatabase();
    $query = $database->prepare('SELECT 1 FROM schema_migrations WHERE name=?');
    $query->execute(['20261201-customer-orders']);
    if ($query->fetchColumn()) return migrateCustomerOrderPayments($database);
    $database->beginTransaction();
    try {
        $database->exec(file_get_contents(ROOT . '/config/customer-orders.sql'));
        $query = $database->prepare('INSERT OR IGNORE INTO settings(name,value) VALUES(?,?)');
        foreach (['orders_enabled'=>false,'order_delivery_threshold'=>30000,'order_delivery_rate'=>1500] as $key=>$value) $query->execute([$key,json_encode($value)]);
        $database->prepare('INSERT INTO schema_migrations(name,applied_at) VALUES(?,?)')->execute(['20261201-customer-orders',gmdate('Y-m-d H:i:s')]);
        $database->commit();
    } catch (Throwable $error) { $database->rollBack(); throw $error; }
    migrateCustomerOrderPayments($database);
    return true;
}

function migrateCustomerOrderPayments(PDO $database): bool
{
    $query=$database->prepare('SELECT 1 FROM schema_migrations WHERE name=?');
    $query->execute(['20261201-order-payment-method']);
    if ($query->fetchColumn()) return false;
    $database->beginTransaction();
    try {
        $columns=$database->query('PRAGMA table_info(customer_orders)')->fetchAll(PDO::FETCH_COLUMN,1);
        if (!in_array('payment_method',$columns,true)) $database->exec("ALTER TABLE customer_orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'manager' CHECK(payment_method IN ('cash','card','manager'))");
        $database->prepare('INSERT INTO schema_migrations(name,applied_at) VALUES(?,?)')->execute(['20261201-order-payment-method',gmdate('Y-m-d H:i:s')]);
        $database->commit();
        return true;
    } catch (Throwable $error) { $database->rollBack(); throw $error; }
}
