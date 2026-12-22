# EventCheck — Use Case Diagram

```plantuml
@startuml
title EventCheck — Use Case Diagram
left to right direction

actor "Student (Participant)" as Student
actor "Club Officer (Organizer)" as Officer
actor "Admin (read-only)" as Admin
actor "Open-Meteo API" as Weather

rectangle "EventCheck" {
  usecase "Register / Login (JWT)" as UC1
  usecase "Browse events & filter by club/type" as UC2
  usecase "View outdoor weather forecast" as UC3
  usecase "Reserve free ticket (1 per event)" as UC4
  usecase "View my QR ticket" as UC5
  usecase "Create event & categories/quotas" as UC6
  usecase "Update category name/quota" as UC7
  usecase "View event attendee list" as UC8
  usecase "Scan & validate QR ticket" as UC9
  usecase "View club participation dashboard" as UC10
  usecase "View all-clubs admin dashboard" as UC11
  usecase "View per-event participation counts" as UC12
}

Student --> UC1
Student --> UC2
Student --> UC3
Student --> UC4
Student --> UC5

Officer --> UC1
Officer --> UC2
Officer --> UC6
Officer --> UC7
Officer --> UC8
Officer --> UC9
Officer --> UC10
Officer --> UC12

Admin --> UC1
Admin --> UC2
Admin --> UC11
Admin --> UC12

UC3 ..> Weather : HTTPS forecast request (4 s timeout)
@enduml
```
