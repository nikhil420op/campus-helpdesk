from frappe.custom.doctype.custom_field.custom_field import create_custom_fields


def after_install():
    create_custom_fields({"HD Ticket": [{
        "fieldname": "campus_history",
        "label": "Campus Status History",
        "fieldtype": "Table",
        "options": "Campus Status History",
        "insert_after": "resolution_details",
        "read_only": 1,
    }]})
